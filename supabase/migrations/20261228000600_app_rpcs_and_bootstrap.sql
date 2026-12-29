-- ============================================================================
-- Migration 0006: Atomic RPCs, First-Admin Bootstrap & Safe App Functions
-- ============================================================================
-- Additive migration — does NOT modify the 5 previously applied migrations.
-- Does NOT enable daily income, ROI, referral commission payouts, or spin cash.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. One-time first super_admin bootstrap (service_role ONLY)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.bootstrap_first_super_admin(p_user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_membership_id UUID;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Target user_id is required.';
  END IF;

  -- Serialize bootstrap calls to prevent race conditions
  PERFORM pg_catalog.pg_advisory_xact_lock(72819401);

  IF EXISTS (
    SELECT 1 FROM public.admin_memberships WHERE role = 'super_admin'
  ) THEN
    RAISE EXCEPTION 'Bootstrap locked: a super_admin membership already exists.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM auth.users WHERE id = p_user_id
  ) THEN
    RAISE EXCEPTION 'Target user does not exist in auth.users.';
  END IF;

  INSERT INTO public.admin_memberships (user_id, role, status, granted_by)
  VALUES (p_user_id, 'super_admin', 'active', p_user_id)
  ON CONFLICT (user_id) DO NOTHING
  RETURNING id INTO v_membership_id;

  IF v_membership_id IS NULL THEN
    RAISE EXCEPTION 'User already has an admin membership record.';
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    p_user_id,
    'bootstrap_first_super_admin',
    'admin_memberships',
    v_membership_id::TEXT,
    jsonb_build_object('role', 'super_admin', 'one_time_bootstrap', true)
  );

  RETURN v_membership_id;
END;
$$;
REVOKE ALL ON FUNCTION public.bootstrap_first_super_admin(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.bootstrap_first_super_admin(UUID) FROM anon;
REVOKE ALL ON FUNCTION public.bootstrap_first_super_admin(UUID) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.bootstrap_first_super_admin(UUID) TO service_role;
-- ----------------------------------------------------------------------------
-- 2. Atomic manual payment approval (super_admin / manager)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.approve_manual_payment(
  p_payment_id UUID,
  p_admin_remarks TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_actor_id UUID := (SELECT auth.uid());
  v_payment public.payments%ROWTYPE;
  v_order public.orders%ROWTYPE;
  v_wallet public.wallet_accounts%ROWTYPE;
  v_balance_after NUMERIC(14,2);
  v_idempotency_key TEXT := 'payment_approve:' || p_payment_id::TEXT;
  v_ledger_id UUID;
BEGIN
  IF v_actor_id IS NULL OR NOT public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[]) THEN
    RAISE EXCEPTION 'Unauthorized: manager or super_admin role required.';
  END IF;

  -- Lock payment row
  SELECT * INTO v_payment
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found.';
  END IF;

  IF v_payment.verification_status <> 'pending' THEN
    RAISE EXCEPTION 'Payment is already % and cannot be approved again.', v_payment.verification_status;
  END IF;

  -- Lock order row and verify ownership & amount match
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = v_payment.order_id
    AND user_id = v_payment.user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Associated order not found or owner mismatch.';
  END IF;

  IF v_order.status <> 'pending' THEN
    RAISE EXCEPTION 'Associated order status is %, expected pending.', v_order.status;
  END IF;

  IF v_order.amount <> v_payment.amount THEN
    RAISE EXCEPTION 'Payment amount does not match order amount.';
  END IF;

  -- Lock wallet (create if missing)
  INSERT INTO public.wallet_accounts (user_id, available_balance, pending_balance, ai_credits, currency_code)
  VALUES (v_payment.user_id, 0.00, 0.00, 0, 'INR')
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.wallet_accounts
  WHERE user_id = v_payment.user_id
  FOR UPDATE;

  v_balance_after := v_wallet.available_balance + v_payment.amount;

  -- Mark payment approved
  UPDATE public.payments
  SET
    verification_status = 'approved',
    admin_remarks = NULLIF(trim(COALESCE(p_admin_remarks, '')), ''),
    verified_by = v_actor_id,
    verified_at = pg_catalog.now()
  WHERE id = v_payment.id;

  -- Mark order paid
  UPDATE public.orders
  SET status = 'paid'
  WHERE id = v_order.id;

  -- Credit wallet atomically
  UPDATE public.wallet_accounts
  SET available_balance = v_balance_after
  WHERE id = v_wallet.id;

  -- Append immutable ledger entry (idempotency_key prevents duplicate credit)
  INSERT INTO public.wallet_ledger (
    wallet_id, user_id, entry_type, direction, amount,
    balance_before, balance_after, idempotency_key, reference_id, description
  )
  VALUES (
    v_wallet.id,
    v_payment.user_id,
    'recharge',
    'credit',
    v_payment.amount,
    v_wallet.available_balance,
    v_balance_after,
    v_idempotency_key,
    v_payment.payment_number,
    'Approved manual UPI payment ' || v_payment.payment_number
  )
  RETURNING id INTO v_ledger_id;

  -- Audit log
  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_actor_id,
    'approve_manual_payment',
    'payments',
    v_payment.id::TEXT,
    jsonb_build_object(
      'order_id', v_order.id,
      'ledger_id', v_ledger_id,
      'amount', v_payment.amount,
      'user_id', v_payment.user_id
    )
  );

  -- Customer notification
  INSERT INTO public.notifications (user_id, title, message, type, link_url, created_by)
  VALUES (
    v_payment.user_id,
    'Payment Approved',
    'Your payment ' || v_payment.payment_number || ' has been verified and credited to your wallet.',
    'success',
    '/payment-history',
    v_actor_id
  );

  RETURN jsonb_build_object(
    'payment_id', v_payment.id,
    'order_id', v_order.id,
    'ledger_id', v_ledger_id,
    'balance_after', v_balance_after
  );
END;
$$;
REVOKE ALL ON FUNCTION public.approve_manual_payment(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.approve_manual_payment(UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.approve_manual_payment(UUID, TEXT) TO authenticated;
-- ----------------------------------------------------------------------------
-- 3. Atomic manual payment rejection (super_admin / manager)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reject_manual_payment(
  p_payment_id UUID,
  p_admin_remarks TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_actor_id UUID := (SELECT auth.uid());
  v_payment public.payments%ROWTYPE;
BEGIN
  IF v_actor_id IS NULL OR NOT public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[]) THEN
    RAISE EXCEPTION 'Unauthorized: manager or super_admin role required.';
  END IF;

  IF p_admin_remarks IS NULL OR char_length(trim(p_admin_remarks)) < 3 THEN
    RAISE EXCEPTION 'Rejection remarks (min 3 characters) are required.';
  END IF;

  SELECT * INTO v_payment
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found.';
  END IF;

  IF v_payment.verification_status <> 'pending' THEN
    RAISE EXCEPTION 'Payment is already % and cannot be rejected.', v_payment.verification_status;
  END IF;

  UPDATE public.payments
  SET
    verification_status = 'rejected',
    admin_remarks = trim(p_admin_remarks),
    verified_by = v_actor_id,
    verified_at = pg_catalog.now()
  WHERE id = v_payment.id;

  UPDATE public.orders
  SET status = 'failed'
  WHERE id = v_payment.order_id AND status = 'pending';

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_actor_id,
    'reject_manual_payment',
    'payments',
    v_payment.id::TEXT,
    jsonb_build_object('remarks', trim(p_admin_remarks), 'user_id', v_payment.user_id)
  );

  INSERT INTO public.notifications (user_id, title, message, type, link_url, created_by)
  VALUES (
    v_payment.user_id,
    'Payment Rejected',
    'Your payment ' || v_payment.payment_number || ' was rejected: ' || trim(p_admin_remarks),
    'warning',
    '/payment-history',
    v_actor_id
  );

  RETURN jsonb_build_object('payment_id', v_payment.id, 'status', 'rejected');
END;
$$;
REVOKE ALL ON FUNCTION public.reject_manual_payment(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reject_manual_payment(UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.reject_manual_payment(UUID, TEXT) TO authenticated;
-- ----------------------------------------------------------------------------
-- 4. Audited Manual Wallet Adjustment (super_admin ONLY)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_adjust_wallet(
  p_target_user_id UUID,
  p_direction TEXT,
  p_amount NUMERIC,
  p_description TEXT,
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_actor_id UUID := (SELECT auth.uid());
  v_wallet public.wallet_accounts%ROWTYPE;
  v_balance_after NUMERIC(14,2);
  v_ledger_id UUID;
BEGIN
  IF v_actor_id IS NULL OR NOT public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[]) THEN
    RAISE EXCEPTION 'Unauthorized: super_admin role required.';
  END IF;

  IF p_direction NOT IN ('credit', 'debit') THEN
    RAISE EXCEPTION 'Invalid direction: must be credit or debit.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Adjustment amount must be greater than zero.';
  END IF;

  IF p_description IS NULL OR char_length(trim(p_description)) < 5 THEN
    RAISE EXCEPTION 'Description (min 5 characters) is required for audit trail.';
  END IF;

  IF p_idempotency_key IS NULL OR char_length(trim(p_idempotency_key)) < 6 THEN
    RAISE EXCEPTION 'A unique idempotency_key is required.';
  END IF;

  INSERT INTO public.wallet_accounts (user_id, available_balance, pending_balance, ai_credits, currency_code)
  VALUES (p_target_user_id, 0.00, 0.00, 0, 'INR')
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.wallet_accounts
  WHERE user_id = p_target_user_id
  FOR UPDATE;

  IF p_direction = 'credit' THEN
    v_balance_after := v_wallet.available_balance + p_amount;
  ELSE
    IF v_wallet.available_balance < p_amount THEN
      RAISE EXCEPTION 'Insufficient wallet balance for debit adjustment.';
    END IF;
    v_balance_after := v_wallet.available_balance - p_amount;
  END IF;

  UPDATE public.wallet_accounts
  SET available_balance = v_balance_after
  WHERE id = v_wallet.id;

  INSERT INTO public.wallet_ledger (
    wallet_id, user_id, entry_type, direction, amount,
    balance_before, balance_after, idempotency_key, reference_id, description
  )
  VALUES (
    v_wallet.id,
    p_target_user_id,
    'admin_adjustment',
    p_direction,
    p_amount,
    v_wallet.available_balance,
    v_balance_after,
    trim(p_idempotency_key),
    'ADMIN-ADJ',
    trim(p_description)
  )
  RETURNING id INTO v_ledger_id;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_actor_id,
    'admin_adjust_wallet',
    'wallet_accounts',
    v_wallet.id::TEXT,
    jsonb_build_object(
      'target_user_id', p_target_user_id,
      'direction', p_direction,
      'amount', p_amount,
      'balance_before', v_wallet.available_balance,
      'balance_after', v_balance_after,
      'ledger_id', v_ledger_id,
      'description', trim(p_description)
    )
  );

  RETURN jsonb_build_object(
    'wallet_id', v_wallet.id,
    'ledger_id', v_ledger_id,
    'balance_after', v_balance_after
  );
END;
$$;
REVOKE ALL ON FUNCTION public.admin_adjust_wallet(UUID, TEXT, NUMERIC, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_adjust_wallet(UUID, TEXT, NUMERIC, TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_wallet(UUID, TEXT, NUMERIC, TEXT, TEXT) TO authenticated;
