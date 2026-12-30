-- ============================================================================
-- Migration 0011: Automatic 24h Daily Income (pg_cron), Execution Monitor,
--                 Deposit Proof Storage Bucket, and Audit Log Hardening
-- ============================================================================
-- Additive migration strictly after 20261228001000.
-- Does NOT modify previously applied migrations (000100..001000).
-- Does NOT drop existing data or weaken RLS.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Ensure pg_cron is enabled for reliable every-minute scheduling
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- ----------------------------------------------------------------------------
-- 2. Reconcile wallet_ledger.entry_type CHECK constraint with app RPC types
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_conname TEXT;
BEGIN
  FOR v_conname IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON t.relnamespace = n.oid
    WHERE n.nspname = 'public'
      AND t.relname = 'wallet_ledger'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%entry_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.wallet_ledger DROP CONSTRAINT %I', v_conname);
  END LOOP;
END $$;

ALTER TABLE public.wallet_ledger
  ADD CONSTRAINT chk_wallet_ledger_entry_type CHECK (
    entry_type IN (
      'recharge',
      'subscription_purchase',
      'withdrawal_request',
      'withdrawal_deduction',
      'withdrawal_refund',
      'admin_adjustment',
      'daily_income',
      'referral_bonus',
      'lucky_spin'
    )
  );

-- ----------------------------------------------------------------------------
-- 3. Extend public.subscriptions with exact 24h schedule & fixed term snapshot
-- ----------------------------------------------------------------------------
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS duration_days INTEGER,
  ADD COLUMN IF NOT EXISTS next_income_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_income_credited_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS income_error_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_income_error TEXT;

-- Backfill fixed duration_days from purchased ai_products / starts_at..expires_at
UPDATE public.subscriptions s
SET duration_days = GREATEST(
  1,
  COALESCE(
    NULLIF(ROUND(EXTRACT(EPOCH FROM (s.expires_at - s.starts_at)) / 86400.0)::INTEGER, 0),
    p.duration_days,
    1
  )
)
FROM public.ai_products p
WHERE s.product_id = p.id
  AND s.duration_days IS NULL;

-- Backfill total_income if missing
UPDATE public.subscriptions
SET total_income = ROUND(COALESCE(daily_income, 0) * GREATEST(1, COALESCE(duration_days, 1)), 2)
WHERE COALESCE(total_income, 0) <= 0
  AND COALESCE(daily_income, 0) > 0;

-- Backfill next_income_at for existing active subscriptions based on their
-- legitimate purchase timestamp + completed 24h cycles (no arbitrary backdating)
UPDATE public.subscriptions
SET next_income_at = s_calc.next_due
FROM (
  SELECT
    id,
    CASE
      WHEN status <> 'active' THEN NULL
      WHEN COALESCE(days_credited, 0) >= GREATEST(1, COALESCE(duration_days, 1)) THEN NULL
      WHEN COALESCE(total_income, 0) > 0 AND COALESCE(income_collected, 0) >= total_income THEN NULL
      ELSE starts_at + ((COALESCE(days_credited, 0) + 1) * INTERVAL '24 hours')
    END AS next_due
  FROM public.subscriptions
) AS s_calc
WHERE public.subscriptions.id = s_calc.id
  AND public.subscriptions.next_income_at IS NULL
  AND s_calc.next_due IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_subscriptions_due_income
  ON public.subscriptions(next_income_at)
  WHERE status = 'active' AND next_income_at IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 4. Execution Monitor Tables (daily_income_runs & daily_income_run_errors)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_income_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_source TEXT NOT NULL DEFAULT 'cron' CHECK (trigger_source IN ('cron', 'admin_retry', 'manual')),
  triggered_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'completed_with_errors', 'failed')),
  subscriptions_processed INTEGER NOT NULL DEFAULT 0,
  credits_succeeded INTEGER NOT NULL DEFAULT 0,
  credits_failed INTEGER NOT NULL DEFAULT 0,
  total_amount_credited NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  error_summary TEXT
);

CREATE INDEX IF NOT EXISTS idx_daily_income_runs_started_at
  ON public.daily_income_runs(started_at DESC);

CREATE TABLE IF NOT EXISTS public.daily_income_run_errors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES public.daily_income_runs(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  cycle_number INTEGER,
  error_message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_income_run_errors_run_id
  ON public.daily_income_run_errors(run_id, created_at DESC);

ALTER TABLE public.daily_income_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_income_run_errors ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'daily_income_runs' AND policyname = 'Admins read daily income runs'
  ) THEN
    CREATE POLICY "Admins read daily income runs"
      ON public.daily_income_runs FOR SELECT
      USING (public.current_user_is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'daily_income_run_errors' AND policyname = 'Admins read daily income run errors'
  ) THEN
    CREATE POLICY "Admins read daily income run errors"
      ON public.daily_income_run_errors FOR SELECT
      USING (public.current_user_is_admin());
  END IF;
END $$;

REVOKE ALL ON TABLE public.daily_income_runs FROM anon;
REVOKE ALL ON TABLE public.daily_income_run_errors FROM anon;
GRANT SELECT ON TABLE public.daily_income_runs TO authenticated;
GRANT SELECT ON TABLE public.daily_income_run_errors TO authenticated;
GRANT ALL ON TABLE public.daily_income_runs TO service_role;
GRANT ALL ON TABLE public.daily_income_run_errors TO service_role;

-- ----------------------------------------------------------------------------
-- 5. Neutralize page-visit daily income RPC so page loads NEVER trigger credits
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_daily_income(p_user_id UUID)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  -- Daily income is now strictly processed by pg_cron via
  -- public.process_due_daily_income() on exact 24-hour purchase cycles.
  RETURN 0;
END;
$$;
REVOKE ALL ON FUNCTION public.process_daily_income(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.process_daily_income(UUID) FROM anon;
REVOKE ALL ON FUNCTION public.process_daily_income(UUID) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.process_daily_income(UUID) TO service_role;

-- ----------------------------------------------------------------------------
-- 6. Update purchase_ai_product to snapshot duration_days & exact next_income_at
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.purchase_ai_product(p_user_id UUID, p_product_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_profile RECORD;
  v_wallet RECORD;
  v_product RECORD;
  v_bought_count INTEGER;
  v_lim INTEGER;
  v_price NUMERIC(12, 2);
  v_new_balance NUMERIC(12, 2);
  v_order_num TEXT;
  v_order_id UUID;
  v_sub_code TEXT;
  v_duration INTEGER;
  v_daily_inc NUMERIC(12, 2);
  v_total_inc NUMERIC(12, 2);
  v_purchased_at TIMESTAMPTZ := pg_catalog.now();
  v_next_income_at TIMESTAMPTZ;
  v_curr_ref_id UUID;
  v_lvl INTEGER;
  v_pct NUMERIC(5, 2);
  v_comm NUMERIC(12, 2);
  v_ref_wallet RECORD;
  v_rates NUMERIC(5, 2)[];
  v_inserted_ref_id UUID;
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_user_id THEN
    RETURN jsonb_build_object('ok', false, 'code', 'forbidden', 'message', 'Cannot purchase for another user.');
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND OR v_profile.status <> 'active' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'auth', 'message', 'Account not found or inactive.');
  END IF;

  SELECT * INTO v_wallet FROM public.wallet_accounts WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'wallet', 'message', 'Wallet account not initialized.');
  END IF;

  SELECT * INTO v_product FROM public.ai_products WHERE id = p_product_id AND status = 'active' LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'not_found', 'message', 'This AI plan is currently unavailable.');
  END IF;

  v_lim := GREATEST(1, v_product.purchase_limit);
  SELECT COUNT(*) INTO v_bought_count FROM public.subscriptions WHERE user_id = p_user_id AND product_id = p_product_id;
  IF v_bought_count >= v_lim THEN
    RETURN jsonb_build_object('ok', false, 'code', 'limit', 'message', 'Purchase limit reached (' || v_bought_count || '/' || v_lim || ') for this AI module.');
  END IF;

  v_price := v_product.subscription_price;
  IF v_price <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'invalid', 'message', 'Invalid product price.');
  END IF;

  IF v_wallet.available_balance < v_price THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'low_balance',
      'message', 'Insufficient balance! You need ₹' || TRIM(TO_CHAR(v_price - v_wallet.available_balance, 'FM999999999.00')) || ' more. Redirecting to recharge...'
    );
  END IF;

  v_new_balance := v_wallet.available_balance - v_price;
  UPDATE public.wallet_accounts
  SET available_balance = v_new_balance,
      ai_credits = ai_credits + v_product.ai_credits_bonus,
      updated_at = v_purchased_at
  WHERE id = v_wallet.id;

  IF v_product.plan_tier = 'vip' AND v_profile.vip_level = 'VIP0' THEN
    UPDATE public.profiles SET vip_level = 'VIP1', updated_at = v_purchased_at WHERE id = p_user_id;
  END IF;

  v_order_num := 'SUB-' || TO_CHAR(v_purchased_at, 'YYYYMMDD') || '-' || UPPER(SUBSTRING(gen_random_uuid()::TEXT, 1, 6));
  INSERT INTO public.orders (order_number, user_id, order_type, product_id, amount, payment_method, status)
  VALUES (v_order_num, p_user_id, 'subscription', p_product_id, v_price, 'WALLET', 'paid')
  RETURNING id INTO v_order_id;

  v_sub_code := 'SUB-' || TO_CHAR(v_purchased_at, 'YYYYMMDD') || '-' || LPAD((FLOOR(RANDOM() * 9000) + 1000)::TEXT, 4, '0');
  v_duration := GREATEST(1, v_product.duration_days);
  v_daily_inc := COALESCE(v_product.daily_income, 0);
  v_total_inc := CASE WHEN COALESCE(v_product.total_income, 0) > 0 THEN v_product.total_income ELSE ROUND(v_daily_inc * v_duration, 2) END;
  v_next_income_at := CASE WHEN v_daily_inc > 0 THEN v_purchased_at + INTERVAL '24 hours' ELSE NULL END;

  INSERT INTO public.subscriptions (
    subscription_code, user_id, product_id, order_id, price_paid,
    daily_income, total_income, duration_days,
    starts_at, expires_at, next_income_at, status
  ) VALUES (
    v_sub_code, p_user_id, p_product_id, v_order_id, v_price,
    v_daily_inc, v_total_inc, v_duration,
    v_purchased_at, v_purchased_at + (v_duration || ' days')::INTERVAL, v_next_income_at, 'active'
  );

  INSERT INTO public.wallet_ledger (
    wallet_id, user_id, entry_type, direction, amount,
    balance_before, balance_after, description, reference_id, idempotency_key
  ) VALUES (
    v_wallet.id, p_user_id, 'subscription_purchase', 'debit', v_price,
    v_wallet.available_balance, v_new_balance,
    'Activated ' || v_product.name || ' (' || v_duration || ' Days)',
    v_order_num,
    'PURCHASE-' || v_order_id::TEXT
  );

  -- 3-Tier Referral Commissions (10% / 3% / 1% defaults from original PHP/database.sql)
  v_curr_ref_id := v_profile.referred_by;
  v_rates := ARRAY[
    public.get_public_setting_text('referral_l1_pct', '10')::NUMERIC,
    public.get_public_setting_text('referral_l2_pct', '3')::NUMERIC,
    public.get_public_setting_text('referral_l3_pct', '1')::NUMERIC
  ];

  FOR v_lvl IN 1..3 LOOP
    EXIT WHEN v_curr_ref_id IS NULL OR v_curr_ref_id = p_user_id;
    v_pct := v_rates[v_lvl];
    v_comm := ROUND(v_price * (v_pct / 100.0), 2);
    IF v_comm > 0 THEN
      SELECT * INTO v_ref_wallet FROM public.wallet_accounts WHERE user_id = v_curr_ref_id FOR UPDATE;
      IF FOUND THEN
        v_inserted_ref_id := NULL;
        INSERT INTO public.referral_commissions (
          referrer_id, referee_id, order_id, level,
          purchase_amount, commission_rate, commission_amount, status
        ) VALUES (
          v_curr_ref_id, p_user_id, v_order_id, v_lvl,
          v_price, v_pct, v_comm, 'credited'
        )
        ON CONFLICT (order_id, level, referrer_id) DO NOTHING
        RETURNING id INTO v_inserted_ref_id;

        IF v_inserted_ref_id IS NOT NULL THEN
          UPDATE public.wallet_accounts
          SET available_balance = available_balance + v_comm, updated_at = v_purchased_at
          WHERE id = v_ref_wallet.id;

          INSERT INTO public.wallet_ledger (
            wallet_id, user_id, entry_type, direction, amount,
            balance_before, balance_after, description, reference_id, idempotency_key
          ) VALUES (
            v_ref_wallet.id, v_curr_ref_id, 'referral_bonus', 'credit', v_comm,
            v_ref_wallet.available_balance, v_ref_wallet.available_balance + v_comm,
            'Level ' || v_lvl || ' Referral Commission (' || v_pct || '%)',
            'REF-' || v_order_id::TEXT,
            'REF-' || v_order_id::TEXT || '-L' || v_lvl::TEXT
          ) ON CONFLICT (idempotency_key) DO NOTHING;

          INSERT INTO public.notifications (user_id, title, message, type, link_url)
          VALUES (
            v_curr_ref_id,
            '💰 Level ' || v_lvl || ' Referral Bonus',
            'Earned ₹' || TRIM(TO_CHAR(v_comm, 'FM999999999.00')) || ' commission from team AI plan purchase.',
            'success',
            '/team'
          );
        END IF;
      END IF;
    END IF;
    SELECT referred_by INTO v_curr_ref_id FROM public.profiles WHERE id = v_curr_ref_id;
  END LOOP;

  INSERT INTO public.notifications (user_id, title, message, type, link_url)
  VALUES (
    p_user_id,
    '⚡ ' || v_product.name || ' Activated',
    'Active for ' || v_duration || ' days (₹' || TRIM(TO_CHAR(v_daily_inc, 'FM999999999')) || '/day). First income scheduled in 24 hours. +' || v_product.ai_credits_bonus || ' AI credits added.',
    'success',
    '/my-modules'
  );

  RETURN jsonb_build_object(
    'ok', true,
    'message', 'Plan activated successfully! Daily income: ₹' || TRIM(TO_CHAR(v_daily_inc, 'FM999999999')) || '/day (first credit in 24 hours).',
    'order_number', v_order_num,
    'next_income_at', v_next_income_at
  );
END;
$$;
REVOKE ALL ON FUNCTION public.purchase_ai_product(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.purchase_ai_product(UUID, UUID) FROM anon;
REVOKE ALL ON FUNCTION public.purchase_ai_product(UUID, UUID) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_ai_product(UUID, UUID) TO service_role;

-- ----------------------------------------------------------------------------
-- 7. Scheduled Automatic Daily Income Processor (exact 24h cycles, idempotent)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_due_daily_income(
  p_trigger_source TEXT DEFAULT 'cron',
  p_triggered_by UUID DEFAULT NULL,
  p_limit INTEGER DEFAULT 500
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_now TIMESTAMPTZ := pg_catalog.now();
  v_run_id UUID;
  v_safe_source TEXT := CASE WHEN p_trigger_source IN ('cron', 'admin_retry', 'manual') THEN p_trigger_source ELSE 'cron' END;
  v_batch_limit INTEGER := LEAST(GREATEST(COALESCE(p_limit, 500), 1), 2000);
  v_sub RECORD;
  v_wallet RECORD;
  v_duration INTEGER;
  v_daily_amt NUMERIC(12, 2);
  v_total_cap NUMERIC(12, 2);
  v_days_credited INTEGER;
  v_income_collected NUMERIC(12, 2);
  v_next_due TIMESTAMPTZ;
  v_remaining NUMERIC(12, 2);
  v_credit_amt NUMERIC(12, 2);
  v_cycle_num INTEGER;
  v_bal_before NUMERIC(14, 2);
  v_bal_after NUMERIC(14, 2);
  v_inserted_id UUID;
  v_idem_key TEXT;
  v_new_status TEXT;
  v_subs_processed INTEGER := 0;
  v_credits_succeeded INTEGER := 0;
  v_credits_failed INTEGER := 0;
  v_total_credited NUMERIC(14, 2) := 0.00;
  v_cycle_guard INTEGER;
  v_err_msg TEXT;
  v_run_status TEXT;
BEGIN
  -- Serialize batch start safely while also locking individual rows with SKIP LOCKED
  INSERT INTO public.daily_income_runs (trigger_source, triggered_by, started_at, status)
  VALUES (v_safe_source, p_triggered_by, v_now, 'running')
  RETURNING id INTO v_run_id;

  FOR v_sub IN
    SELECT s.*, p.name AS product_name, p.duration_days AS prod_duration_days
    FROM public.subscriptions s
    JOIN public.ai_products p ON p.id = s.product_id
    WHERE s.status = 'active'
      AND s.next_income_at IS NOT NULL
      AND s.next_income_at <= v_now
    ORDER BY s.next_income_at ASC
    LIMIT v_batch_limit
    FOR UPDATE OF s SKIP LOCKED
  LOOP
    v_subs_processed := v_subs_processed + 1;
    v_cycle_num := NULL;

    BEGIN
      v_duration := GREATEST(1, COALESCE(v_sub.duration_days, v_sub.prod_duration_days, 1));
      v_daily_amt := ROUND(COALESCE(v_sub.daily_income, 0), 2);
      v_total_cap := CASE
        WHEN COALESCE(v_sub.total_income, 0) > 0 THEN ROUND(v_sub.total_income, 2)
        ELSE ROUND(v_daily_amt * v_duration, 2)
      END;
      v_days_credited := COALESCE(v_sub.days_credited, 0);
      v_income_collected := ROUND(COALESCE(v_sub.income_collected, 0), 2);
      v_next_due := v_sub.next_income_at;

      -- Stop if daily income invalid, duration reached, or total cap already reached
      IF v_daily_amt <= 0 OR v_days_credited >= v_duration OR (v_total_cap > 0 AND v_income_collected >= v_total_cap) THEN
        UPDATE public.subscriptions
        SET status = CASE WHEN v_daily_amt > 0 THEN 'expired' ELSE status END,
            next_income_at = NULL,
            updated_at = v_now
        WHERE id = v_sub.id;
        CONTINUE;
      END IF;

      -- Lock user's wallet atomically
      SELECT * INTO v_wallet
      FROM public.wallet_accounts
      WHERE user_id = v_sub.user_id
      FOR UPDATE;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Wallet account missing for user %', v_sub.user_id;
      END IF;

      v_cycle_guard := 0;
      WHILE v_next_due <= v_now
        AND v_days_credited < v_duration
        AND v_income_collected < v_total_cap
        AND v_cycle_guard < 365
      LOOP
        v_cycle_guard := v_cycle_guard + 1;
        v_cycle_num := v_days_credited + 1;
        v_remaining := ROUND(v_total_cap - v_income_collected, 2);
        v_credit_amt := LEAST(v_daily_amt, v_remaining);

        IF v_credit_amt <= 0 THEN
          EXIT;
        END IF;

        v_idem_key := 'SUB-CYCLE-' || v_sub.id::TEXT || '-' || v_cycle_num::TEXT;
        v_bal_before := v_wallet.available_balance;
        v_bal_after := v_bal_before + v_credit_amt;
        v_inserted_id := NULL;

        INSERT INTO public.wallet_ledger (
          wallet_id, user_id, entry_type, direction, amount,
          balance_before, balance_after, description, reference_id, idempotency_key
        ) VALUES (
          v_wallet.id,
          v_sub.user_id,
          'daily_income',
          'credit',
          v_credit_amt,
          v_bal_before,
          v_bal_after,
          'Daily AI Income: ' || v_sub.product_name || ' (Cycle ' || v_cycle_num || '/' || v_duration || ')',
          v_sub.subscription_code,
          v_idem_key
        )
        ON CONFLICT (idempotency_key) DO NOTHING
        RETURNING id INTO v_inserted_id;

        IF v_inserted_id IS NOT NULL THEN
          UPDATE public.wallet_accounts
          SET available_balance = v_bal_after,
              updated_at = v_now
          WHERE id = v_wallet.id;
          v_wallet.available_balance := v_bal_after;

          v_income_collected := ROUND(v_income_collected + v_credit_amt, 2);
          v_days_credited := v_cycle_num;
          v_total_credited := ROUND(v_total_credited + v_credit_amt, 2);
          v_credits_succeeded := v_credits_succeeded + 1;

          INSERT INTO public.notifications (user_id, title, message, type, link_url)
          VALUES (
            v_sub.user_id,
            '💰 Daily AI Return Credited',
            '₹' || TRIM(TO_CHAR(v_credit_amt, 'FM999999999.00')) || ' daily income from ' || v_sub.product_name || ' (Cycle ' || v_cycle_num || '/' || v_duration || ') has been added to your wallet.',
            'success',
            '/my-modules'
          );
        ELSE
          -- Cycle already credited in an earlier concurrent run; advance safely without double credit
          v_days_credited := v_cycle_num;
        END IF;

        -- Advance exactly 24 hours from previous due timestamp
        v_next_due := v_next_due + INTERVAL '24 hours';
      END LOOP;

      v_new_status := CASE
        WHEN v_days_credited >= v_duration OR v_income_collected >= v_total_cap THEN 'expired'
        ELSE 'active'
      END;

      UPDATE public.subscriptions
      SET days_credited = v_days_credited,
          income_collected = v_income_collected,
          last_income_date = (v_now AT TIME ZONE 'UTC')::DATE,
          last_income_credited_at = v_now,
          next_income_at = CASE WHEN v_new_status = 'expired' THEN NULL ELSE v_next_due END,
          status = v_new_status,
          income_error_count = 0,
          last_income_error = NULL,
          updated_at = v_now
      WHERE id = v_sub.id;

    EXCEPTION WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS v_err_msg = MESSAGE_TEXT;
      v_credits_failed := v_credits_failed + 1;

      INSERT INTO public.daily_income_run_errors (
        run_id, subscription_id, user_id, cycle_number, error_message
      ) VALUES (
        v_run_id, v_sub.id, v_sub.user_id, v_cycle_num, LEFT(v_err_msg, 1000)
      );

      UPDATE public.subscriptions
      SET income_error_count = COALESCE(income_error_count, 0) + 1,
          last_income_error = LEFT(v_err_msg, 500),
          updated_at = v_now
      WHERE id = v_sub.id;
    END;
  END LOOP;

  v_run_status := CASE
    WHEN v_credits_failed > 0 THEN 'completed_with_errors'
    ELSE 'completed'
  END;

  UPDATE public.daily_income_runs
  SET finished_at = pg_catalog.now(),
      status = v_run_status,
      subscriptions_processed = v_subs_processed,
      credits_succeeded = v_credits_succeeded,
      credits_failed = v_credits_failed,
      total_amount_credited = v_total_credited,
      error_summary = CASE WHEN v_credits_failed > 0 THEN v_credits_failed || ' subscription(s) failed; see daily_income_run_errors.' ELSE NULL END
  WHERE id = v_run_id;

  RETURN jsonb_build_object(
    'ok', true,
    'run_id', v_run_id,
    'status', v_run_status,
    'subscriptions_processed', v_subs_processed,
    'credits_succeeded', v_credits_succeeded,
    'credits_failed', v_credits_failed,
    'total_amount_credited', v_total_credited
  );
END;
$$;

REVOKE ALL ON FUNCTION public.process_due_daily_income(TEXT, UUID, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.process_due_daily_income(TEXT, UUID, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.process_due_daily_income(TEXT, UUID, INTEGER) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.process_due_daily_income(TEXT, UUID, INTEGER) TO service_role;

-- ----------------------------------------------------------------------------
-- 8. Schedule pg_cron job to execute every minute
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_job_id BIGINT;
BEGIN
  FOR v_job_id IN
    SELECT jobid FROM cron.job WHERE jobname = 'marco-daily-income-every-minute'
  LOOP
    PERFORM cron.unschedule(v_job_id);
  END LOOP;

  PERFORM cron.schedule(
    'marco-daily-income-every-minute',
    '* * * * *',
    $cron$SELECT public.process_due_daily_income('cron', NULL, 500);$cron$
  );
END $$;

-- Helper RPC for admin monitor to inspect pg_cron schedule safely (admin-only)
CREATE OR REPLACE FUNCTION public.get_daily_income_cron_status()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_job RECORD;
  v_last_detail RECORD;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.current_user_is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator privileges required.';
  END IF;

  SELECT jobid, jobname, schedule, active, nodename
  INTO v_job
  FROM cron.job
  WHERE jobname = 'marco-daily-income-every-minute'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('scheduled', false);
  END IF;

  SELECT status, return_message, start_time, end_time
  INTO v_last_detail
  FROM cron.job_run_details
  WHERE jobid = v_job.jobid
  ORDER BY start_time DESC
  LIMIT 1;

  RETURN jsonb_build_object(
    'scheduled', true,
    'jobid', v_job.jobid,
    'jobname', v_job.jobname,
    'schedule', v_job.schedule,
    'active', v_job.active,
    'last_run', CASE
      WHEN v_last_detail.start_time IS NOT NULL THEN jsonb_build_object(
        'status', v_last_detail.status,
        'return_message', v_last_detail.return_message,
        'start_time', v_last_detail.start_time,
        'end_time', v_last_detail.end_time
      )
      ELSE NULL
    END
  );
END;
$$;
REVOKE ALL ON FUNCTION public.get_daily_income_cron_status() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_daily_income_cron_status() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_daily_income_cron_status() TO authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 9. Make payments.payment_reference optional for screenshot-based deposits
--    (Preserves all historical UTR values and unique active UTR protection)
-- ----------------------------------------------------------------------------
ALTER TABLE public.payments
  ALTER COLUMN payment_reference DROP NOT NULL;

DO $$
DECLARE
  v_conname TEXT;
BEGIN
  FOR v_conname IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON t.relnamespace = n.oid
    WHERE n.nspname = 'public'
      AND t.relname = 'payments'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%payment_reference%'
  LOOP
    EXECUTE format('ALTER TABLE public.payments DROP CONSTRAINT %I', v_conname);
  END LOOP;
END $$;

ALTER TABLE public.payments
  ADD CONSTRAINT chk_payments_reference_or_receipt CHECK (
    (payment_reference IS NULL OR char_length(trim(payment_reference)) >= 6)
    AND (payment_reference IS NOT NULL OR NULLIF(trim(COALESCE(receipt_storage_path, '')), '') IS NOT NULL)
  );

DROP INDEX IF EXISTS public.uq_payments_active_reference;
CREATE UNIQUE INDEX uq_payments_active_reference
  ON public.payments ((lower(trim(payment_reference))))
  WHERE verification_status IN ('pending', 'approved')
    AND payment_reference IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 10. Create private Supabase Storage bucket 'deposit-proofs' & RLS policies
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'deposit-proofs',
  'deposit-proofs',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'deposit_proofs_owner_insert'
  ) THEN
    CREATE POLICY "deposit_proofs_owner_insert"
      ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (
        bucket_id = 'deposit-proofs'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'deposit_proofs_owner_or_admin_select'
  ) THEN
    CREATE POLICY "deposit_proofs_owner_or_admin_select"
      ON storage.objects FOR SELECT TO authenticated
      USING (
        bucket_id = 'deposit-proofs'
        AND (
          (storage.foldername(name))[1] = auth.uid()::text
          OR public.current_user_is_admin()
        )
      );
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 11. Harden admin_audit_logs to be append-only for authenticated admins
-- ----------------------------------------------------------------------------
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

REVOKE UPDATE, DELETE ON TABLE public.admin_audit_logs FROM anon;
REVOKE UPDATE, DELETE ON TABLE public.admin_audit_logs FROM authenticated;
GRANT SELECT, INSERT ON TABLE public.admin_audit_logs TO authenticated;
GRANT ALL ON TABLE public.admin_audit_logs TO service_role;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'admin_audit_logs' AND policyname = 'Admins append audit logs'
  ) THEN
    CREATE POLICY "Admins append audit logs"
      ON public.admin_audit_logs FOR INSERT TO authenticated
      WITH CHECK (
        public.current_user_is_admin()
        AND actor_id = auth.uid()
      );
  END IF;
END $$;
