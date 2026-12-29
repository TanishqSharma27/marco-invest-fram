-- ====================================================================
-- MARCO AI TOOLS — ADDITIVE RECONCILIATION MIGRATION (HARDENED)
-- Strictly after applied remote migration 20261228000600_app_rpcs_and_bootstrap
-- DO NOT MODIFY PREVIOUSLY APPLIED MIGRATIONS (000100..000600).
-- Safe & idempotent: adds missing PHP-original columns/tables/RPCs with
-- strict SECURITY DEFINER authorization & privilege revocations.
-- ====================================================================

-- 1. Extend public.profiles with original optional display fields
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS vip_level TEXT NOT NULL DEFAULT 'VIP0',
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

-- 2. Extend public.ai_products with original PHP display & payout metadata
ALTER TABLE public.ai_products
  ADD COLUMN IF NOT EXISTS ai_model TEXT NOT NULL DEFAULT 'GPT-4o Omni',
  ADD COLUMN IF NOT EXISTS plan_tier TEXT NOT NULL DEFAULT 'normal' CHECK (plan_tier IN ('normal', 'vip')),
  ADD COLUMN IF NOT EXISTS icon TEXT NOT NULL DEFAULT 'cpu',
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS badge_text TEXT,
  ADD COLUMN IF NOT EXISTS daily_income NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS total_income NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS is_offer_plan BOOLEAN NOT NULL DEFAULT FALSE;

-- 3. Extend public.subscriptions with original daily income tracking columns
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS daily_income NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS total_income NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS income_collected NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS days_credited INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_income_date DATE;

-- 4. Add referral_commissions table (UUID keys linked to public.profiles & public.orders)
CREATE TABLE IF NOT EXISTS public.referral_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  referee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  level SMALLINT NOT NULL CHECK (level IN (1, 2, 3)),
  purchase_amount NUMERIC(12, 2) NOT NULL,
  commission_rate NUMERIC(5, 2) NOT NULL,
  commission_amount NUMERIC(12, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'credited' CHECK (status IN ('credited', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (order_id, level, referrer_id)
);

CREATE INDEX IF NOT EXISTS idx_ref_comm_referrer ON public.referral_commissions(referrer_id);
CREATE INDEX IF NOT EXISTS idx_ref_comm_referee ON public.referral_commissions(referee_id);

ALTER TABLE public.referral_commissions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'referral_commissions' AND policyname = 'Users read own referral commissions'
  ) THEN
    CREATE POLICY "Users read own referral commissions"
      ON public.referral_commissions FOR SELECT
      USING (referrer_id = auth.uid() OR public.current_user_is_admin());
  END IF;
END $$;

-- 5. Add lucky_spins table (daily spin limit enforced by unique user_id + spun_date)
CREATE TABLE IF NOT EXISTS public.lucky_spins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  prize_amount NUMERIC(10, 2) NOT NULL CHECK (prize_amount > 0),
  segment_index SMALLINT NOT NULL CHECK (segment_index BETWEEN 1 AND 8),
  spun_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, spun_date)
);

CREATE INDEX IF NOT EXISTS idx_lucky_spins_user_date ON public.lucky_spins(user_id, spun_date);

ALTER TABLE public.lucky_spins ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'lucky_spins' AND policyname = 'Users read own lucky spins'
  ) THEN
    CREATE POLICY "Users read own lucky spins"
      ON public.lucky_spins FOR SELECT
      USING (user_id = auth.uid() OR public.current_user_is_admin());
  END IF;
END $$;

-- 6. Add payout account table (stores masked account number + SHA-256 fingerprint, no plaintext secrets)
CREATE TABLE IF NOT EXISTS public.user_payout_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  holder_name TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_last4 TEXT NOT NULL,
  account_mask TEXT NOT NULL,
  account_fingerprint TEXT NOT NULL,
  ifsc_code TEXT NOT NULL,
  upi_id TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_payout_accounts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_payout_accounts' AND policyname = 'Users manage own payout account'
  ) THEN
    CREATE POLICY "Users manage own payout account"
      ON public.user_payout_accounts FOR ALL
      USING (user_id = auth.uid() OR public.current_user_is_admin())
      WITH CHECK (user_id = auth.uid());
  END IF;
END $$;

-- 7. Helper to read numeric setting from public_settings with fallback
CREATE OR REPLACE FUNCTION public.get_public_setting_text(p_key TEXT, p_default TEXT DEFAULT '')
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT trim(both '"' from value::TEXT) FROM public.public_settings WHERE key = p_key LIMIT 1),
    p_default
  );
$$;

-- 8. Atomic Daily Income Settlement (owner-only or service_role)
CREATE OR REPLACE FUNCTION public.process_daily_income(p_user_id UUID)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub RECORD;
  v_wallet RECORD;
  v_today DATE := CURRENT_DATE;
  v_duration INTEGER;
  v_days_elapsed INTEGER;
  v_target_days INTEGER;
  v_days_due INTEGER;
  v_credit_amt NUMERIC(12, 2);
  v_bal_before NUMERIC(12, 2);
  v_bal_after NUMERIC(12, 2);
  v_new_days INTEGER;
  v_new_status TEXT;
  v_total_credited NUMERIC(12, 2) := 0;
  v_inserted_id UUID;
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_user_id AND NOT public.current_user_is_admin() THEN
    RAISE EXCEPTION 'Forbidden: cannot settle daily income for another user';
  END IF;

  SELECT * INTO v_wallet FROM public.wallet_accounts WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  FOR v_sub IN
    SELECT s.*, p.name AS product_name, p.duration_days AS prod_duration
    FROM public.subscriptions s
    JOIN public.ai_products p ON s.product_id = p.id
    WHERE s.user_id = p_user_id AND s.status = 'active'
    FOR UPDATE
  LOOP
    v_duration := GREATEST(1, v_sub.prod_duration);
    v_days_elapsed := GREATEST(0, (v_today - v_sub.starts_at::DATE));
    v_target_days := LEAST(v_duration, v_days_elapsed);
    v_days_due := v_target_days - COALESCE(v_sub.days_credited, 0);

    IF v_days_due > 0 AND COALESCE(v_sub.daily_income, 0) > 0 THEN
      v_new_days := COALESCE(v_sub.days_credited, 0) + v_days_due;
      v_credit_amt := ROUND(v_sub.daily_income * v_days_due, 2);
      v_bal_before := v_wallet.available_balance;
      v_bal_after := v_bal_before + v_credit_amt;

      v_inserted_id := NULL;
      INSERT INTO public.wallet_ledger (
        wallet_id, user_id, entry_type, direction, amount,
        balance_before, balance_after, description, reference_id, idempotency_key
      ) VALUES (
        v_wallet.id, p_user_id, 'daily_income', 'credit', v_credit_amt,
        v_bal_before, v_bal_after,
        'Daily AI Income: ' || v_sub.product_name || ' (' || v_days_due || ' day' || CASE WHEN v_days_due > 1 THEN 's' ELSE '' END || ')',
        v_sub.subscription_code,
        'DAILY-' || v_sub.id::TEXT || '-' || v_new_days::TEXT
      )
      ON CONFLICT (idempotency_key) DO NOTHING
      RETURNING id INTO v_inserted_id;

      IF v_inserted_id IS NOT NULL THEN
        UPDATE public.wallet_accounts
        SET available_balance = v_bal_after, updated_at = NOW()
        WHERE id = v_wallet.id;
        v_wallet.available_balance := v_bal_after;

        v_new_status := CASE WHEN v_new_days >= v_duration THEN 'expired' ELSE 'active' END;
        UPDATE public.subscriptions
        SET days_credited = v_new_days,
            income_collected = COALESCE(income_collected, 0) + v_credit_amt,
            last_income_date = v_today,
            status = v_new_status,
            updated_at = NOW()
        WHERE id = v_sub.id;

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
          p_user_id,
          '💰 Daily AI Return Credited',
          '₹' || TRIM(TO_CHAR(v_credit_amt, 'FM999999999.00')) || ' daily income from ' || v_sub.product_name || ' has been added to your wallet.',
          'success',
          '/my-modules'
        );

        v_total_credited := v_total_credited + v_credit_amt;
      END IF;
    ELSIF COALESCE(v_sub.days_credited, 0) >= v_duration THEN
      UPDATE public.subscriptions SET status = 'expired', updated_at = NOW() WHERE id = v_sub.id;
    END IF;
  END LOOP;

  RETURN v_total_credited;
END;
$$;

-- 9. Atomic Wallet Purchase of AI Plan (owner-only or service_role)
CREATE OR REPLACE FUNCTION public.purchase_ai_product(p_user_id UUID, p_product_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
      updated_at = NOW()
  WHERE id = v_wallet.id;

  IF v_product.plan_tier = 'vip' AND v_profile.vip_level = 'VIP0' THEN
    UPDATE public.profiles SET vip_level = 'VIP1', updated_at = NOW() WHERE id = p_user_id;
  END IF;

  v_order_num := 'SUB-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || UPPER(SUBSTRING(gen_random_uuid()::TEXT, 1, 6));
  INSERT INTO public.orders (order_number, user_id, order_type, product_id, amount, payment_method, status)
  VALUES (v_order_num, p_user_id, 'subscription', p_product_id, v_price, 'WALLET', 'paid')
  RETURNING id INTO v_order_id;

  v_sub_code := 'SUB-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD((FLOOR(RANDOM() * 9000) + 1000)::TEXT, 4, '0');
  v_duration := GREATEST(1, v_product.duration_days);
  v_daily_inc := COALESCE(v_product.daily_income, 0);
  v_total_inc := CASE WHEN COALESCE(v_product.total_income, 0) > 0 THEN v_product.total_income ELSE ROUND(v_daily_inc * v_duration, 2) END;

  INSERT INTO public.subscriptions (
    subscription_code, user_id, product_id, order_id, price_paid,
    daily_income, total_income, starts_at, expires_at, status
  ) VALUES (
    v_sub_code, p_user_id, p_product_id, v_order_id, v_price,
    v_daily_inc, v_total_inc, NOW(), NOW() + (v_duration || ' days')::INTERVAL, 'active'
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
          SET available_balance = available_balance + v_comm, updated_at = NOW()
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
    'Active for ' || v_duration || ' days (₹' || TRIM(TO_CHAR(v_daily_inc, 'FM999999999')) || '/day). +' || v_product.ai_credits_bonus || ' AI credits added.',
    'success',
    '/my-modules'
  );

  RETURN jsonb_build_object(
    'ok', true,
    'message', 'Plan activated successfully! Daily income: ₹' || TRIM(TO_CHAR(v_daily_inc, 'FM999999999')) || '/day',
    'order_number', v_order_num
  );
END;
$$;

-- 10. Atomic Lucky Spin (exact segments & weights from original spin.php; owner-only or service_role)
CREATE OR REPLACE FUNCTION public.spin_lucky_wheel(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet RECORD;
  v_active_subs INTEGER;
  v_spun_today INTEGER;
  v_rand INTEGER;
  v_cum INTEGER := 0;
  v_pos INTEGER := 1;
  v_weights INTEGER[] := ARRAY[25, 20, 15, 10, 5, 10, 10, 5];
  v_segments NUMERIC[] := ARRAY[200, 250, 300, 350, 400, 250, 300, 200];
  v_prize NUMERIC(10, 2);
  v_i INTEGER;
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_user_id THEN
    RETURN jsonb_build_object('ok', false, 'msg', 'Cannot spin for another user.', 'chances_left', 0);
  END IF;

  SELECT * INTO v_wallet FROM public.wallet_accounts WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'msg', 'Wallet account not found.', 'chances_left', 0);
  END IF;

  SELECT COUNT(*) INTO v_active_subs FROM public.subscriptions WHERE user_id = p_user_id AND status = 'active';
  IF v_active_subs <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'msg', 'Buy any AI plan first to unlock your daily free spin!', 'chances_left', 0);
  END IF;

  SELECT COUNT(*) INTO v_spun_today FROM public.lucky_spins WHERE user_id = p_user_id AND spun_date = CURRENT_DATE;
  IF v_spun_today > 0 THEN
    RETURN jsonb_build_object('ok', false, 'msg', 'You already used today''s spin. Come back tomorrow!', 'chances_left', 0);
  END IF;

  v_rand := FLOOR(RANDOM() * 100)::INTEGER + 1;
  FOR v_i IN 1..8 LOOP
    v_cum := v_cum + v_weights[v_i];
    IF v_rand <= v_cum THEN
      v_pos := v_i;
      EXIT;
    END IF;
  END LOOP;

  v_prize := v_segments[v_pos];

  INSERT INTO public.lucky_spins (user_id, prize_amount, segment_index, spun_date)
  VALUES (p_user_id, v_prize, v_pos, CURRENT_DATE);

  UPDATE public.wallet_accounts
  SET available_balance = available_balance + v_prize, updated_at = NOW()
  WHERE id = v_wallet.id;

  INSERT INTO public.wallet_ledger (
    wallet_id, user_id, entry_type, direction, amount,
    balance_before, balance_after, description, reference_id, idempotency_key
  ) VALUES (
    v_wallet.id, p_user_id, 'lucky_spin', 'credit', v_prize,
    v_wallet.available_balance, v_wallet.available_balance + v_prize,
    'Lucky Wheel Daily Cash Reward (₹' || TRIM(TO_CHAR(v_prize, 'FM999999999')) || ')',
    'SPIN-' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD'),
    'SPIN-' || p_user_id::TEXT || '-' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD')
  );

  INSERT INTO public.notifications (user_id, title, message, type, link_url)
  VALUES (
    p_user_id,
    '🎡 Lucky Spin Prize Won!',
    'Congratulations! You won ₹' || TRIM(TO_CHAR(v_prize, 'FM999999999')) || ' on the Lucky Wheel.',
    'success',
    '/spin'
  );

  RETURN jsonb_build_object(
    'ok', true,
    'position', v_pos,
    'chances_left', 0,
    'prize', jsonb_build_object('amount', v_prize, 'label', '₹' || TRIM(TO_CHAR(v_prize, 'FM999999999'))),
    'msg', 'Your ₹' || TRIM(TO_CHAR(v_prize, 'FM999999999')) || ' reward has been credited to your wallet!'
  );
END;
$$;

-- 11. Atomic Withdrawal Submission (owner-only or service_role)
CREATE OR REPLACE FUNCTION public.submit_withdrawal_request(
  p_user_id UUID,
  p_amount NUMERIC,
  p_payout_method TEXT,
  p_payout_destination_ref TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet RECORD;
  v_min NUMERIC(12, 2);
  v_fee_pct NUMERIC(5, 2);
  v_fee NUMERIC(12, 2);
  v_net NUMERIC(12, 2);
  v_new_bal NUMERIC(12, 2);
  v_wd_num TEXT;
  v_wd_id UUID;
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_user_id THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Cannot submit withdrawal for another user.');
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Withdrawal amount must be positive.');
  END IF;

  IF p_payout_method NOT IN ('bank', 'upi') OR NULLIF(TRIM(COALESCE(p_payout_destination_ref, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Invalid payout method or destination.');
  END IF;

  v_min := public.get_public_setting_text('min_withdrawal', '120')::NUMERIC;
  v_fee_pct := public.get_public_setting_text('withdrawal_fee_pct', '10')::NUMERIC;

  IF p_amount < v_min THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Minimum withdrawal amount is ₹' || TRIM(TO_CHAR(v_min, 'FM999999999')) || '.');
  END IF;

  SELECT * INTO v_wallet FROM public.wallet_accounts WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Wallet account not found.');
  END IF;

  IF p_amount > v_wallet.available_balance THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Insufficient available balance.');
  END IF;

  v_fee := ROUND(p_amount * (v_fee_pct / 100.0), 2);
  v_net := GREATEST(0, ROUND(p_amount - v_fee, 2));
  v_new_bal := v_wallet.available_balance - p_amount;
  v_wd_num := 'WD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD((FLOOR(RANDOM() * 90000) + 10000)::TEXT, 5, '0');

  UPDATE public.wallet_accounts
  SET available_balance = v_new_bal,
      pending_balance = pending_balance + p_amount,
      updated_at = NOW()
  WHERE id = v_wallet.id;

  INSERT INTO public.withdrawal_requests (
    withdrawal_number, user_id, amount, fee_amount, net_amount,
    payout_method, payout_destination_ref, status
  ) VALUES (
    v_wd_num, p_user_id, p_amount, v_fee, v_net,
    p_payout_method, TRIM(p_payout_destination_ref), 'pending'
  ) RETURNING id INTO v_wd_id;

  INSERT INTO public.wallet_ledger (
    wallet_id, user_id, entry_type, direction, amount,
    balance_before, balance_after, description, reference_id, idempotency_key
  ) VALUES (
    v_wallet.id, p_user_id, 'withdrawal_deduction', 'debit', p_amount,
    v_wallet.available_balance, v_new_bal,
    'Payout Request ' || v_wd_num || ' (Net: ₹' || TRIM(TO_CHAR(v_net, 'FM999999999.00')) || ')',
    v_wd_num,
    'WD-' || v_wd_id::TEXT
  );

  INSERT INTO public.notifications (user_id, title, message, type, link_url)
  VALUES (
    p_user_id,
    '⏳ Payout Request Submitted',
    'Your withdrawal of ₹' || TRIM(TO_CHAR(p_amount, 'FM999999999.00')) || ' (Net: ₹' || TRIM(TO_CHAR(v_net, 'FM999999999.00')) || ') is Pending Review.',
    'info',
    '/withdraw'
  );

  RETURN jsonb_build_object(
    'ok', true,
    'withdrawal_number', v_wd_num,
    'net_amount', v_net,
    'message', 'Withdrawal request ' || v_wd_num || ' submitted! Net payout: ₹' || TRIM(TO_CHAR(v_net, 'FM999999999.00'))
  );
END;
$$;

-- 12. Admin Reject Withdrawal & Refund (NEVER trusts supplied admin UUID; verifies auth.uid() admin membership)
CREATE OR REPLACE FUNCTION public.admin_reject_withdrawal_request(
  p_withdrawal_id UUID,
  p_reason TEXT DEFAULT 'Invalid bank IFSC or account number'
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_wd RECORD;
  v_wallet RECORD;
  v_new_bal NUMERIC(12, 2);
  v_inserted_id UUID;
BEGIN
  IF v_actor_id IS NULL OR NOT public.current_user_is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Forbidden: administrator privileges required.');
  END IF;

  SELECT * INTO v_wd
  FROM public.withdrawal_requests
  WHERE id = p_withdrawal_id AND status IN ('pending', 'under_review', 'approved')
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Withdrawal request not found or already finalized.');
  END IF;

  SELECT * INTO v_wallet FROM public.wallet_accounts WHERE user_id = v_wd.user_id FOR UPDATE;
  v_new_bal := v_wallet.available_balance + v_wd.amount;

  INSERT INTO public.wallet_ledger (
    wallet_id, user_id, entry_type, direction, amount,
    balance_before, balance_after, description, reference_id, idempotency_key
  ) VALUES (
    v_wallet.id, v_wd.user_id, 'withdrawal_refund', 'credit', v_wd.amount,
    v_wallet.available_balance, v_new_bal,
    'Refund for Rejected Payout ' || v_wd.withdrawal_number,
    v_wd.withdrawal_number,
    'WD-REFUND-' || v_wd.id::TEXT
  )
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING id INTO v_inserted_id;

  IF v_inserted_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Withdrawal was already refunded.');
  END IF;

  UPDATE public.withdrawal_requests
  SET status = 'rejected',
      admin_remarks = COALESCE(NULLIF(TRIM(p_reason), ''), 'Rejected by Admin'),
      processed_by = v_actor_id,
      processed_at = NOW(),
      updated_at = NOW()
  WHERE id = p_withdrawal_id;

  UPDATE public.wallet_accounts
  SET available_balance = v_new_bal,
      pending_balance = GREATEST(0, pending_balance - v_wd.amount),
      updated_at = NOW()
  WHERE id = v_wallet.id;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_actor_id,
    'withdrawal_rejected_refunded',
    'withdrawal_requests',
    v_wd.id::TEXT,
    jsonb_build_object('amount', v_wd.amount, 'reason', p_reason)
  );

  INSERT INTO public.notifications (user_id, title, message, type, link_url)
  VALUES (
    v_wd.user_id,
    '✕ Withdrawal Rejected & Refunded',
    'Your withdrawal of ₹' || TRIM(TO_CHAR(v_wd.amount, 'FM999999999.00')) || ' was rejected (' || COALESCE(NULLIF(TRIM(p_reason), ''), 'Rejected by Admin') || '). The full amount has been refunded back to your wallet.',
    'alert',
    '/withdraw'
  );

  RETURN jsonb_build_object('ok', true, 'message', 'Withdrawal rejected and refunded.');
END;
$$;

-- 13. Restrict RPC execution privileges strictly
REVOKE ALL ON FUNCTION public.get_public_setting_text(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.process_daily_income(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.purchase_ai_product(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.spin_lucky_wheel(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.submit_withdrawal_request(UUID, NUMERIC, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_reject_withdrawal_request(UUID, TEXT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_public_setting_text(TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.process_daily_income(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.purchase_ai_product(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.spin_lucky_wheel(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.submit_withdrawal_request(UUID, NUMERIC, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_reject_withdrawal_request(UUID, TEXT) TO authenticated;
