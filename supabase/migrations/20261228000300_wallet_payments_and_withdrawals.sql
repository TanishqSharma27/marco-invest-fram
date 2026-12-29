-- ============================================================================
-- Migration 0003: Wallet Accounts, Append-Only Ledger, Payments & Withdrawals
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Wallet Accounts (1 per user, server-managed only)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wallet_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT,
  available_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (available_balance >= 0),
  pending_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (pending_balance >= 0),
  ai_credits INTEGER NOT NULL DEFAULT 0 CHECK (ai_credits >= 0),
  currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_wallet_accounts_id_user UNIQUE (id, user_id)
);
DROP TRIGGER IF EXISTS trg_wallet_accounts_updated_at ON public.wallet_accounts;
CREATE TRIGGER trg_wallet_accounts_updated_at
  BEFORE UPDATE ON public.wallet_accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
-- ----------------------------------------------------------------------------
-- 2. Wallet Ledger (Append-only financial audit trail)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wallet_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  entry_type TEXT NOT NULL CHECK (
    entry_type IN (
      'recharge',
      'subscription_purchase',
      'withdrawal_request',
      'withdrawal_refund',
      'admin_adjustment'
    )
  ),
  direction TEXT NOT NULL CHECK (direction IN ('credit', 'debit')),
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  balance_before NUMERIC(14,2) NOT NULL CHECK (balance_before >= 0),
  balance_after NUMERIC(14,2) NOT NULL CHECK (balance_after >= 0),
  idempotency_key TEXT NOT NULL UNIQUE,
  reference_id TEXT,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_wallet_ledger_wallet_owner
    FOREIGN KEY (wallet_id, user_id)
    REFERENCES public.wallet_accounts(id, user_id)
    ON DELETE RESTRICT,
  CONSTRAINT chk_wallet_ledger_math CHECK (
    (direction = 'credit' AND balance_after = balance_before + amount)
    OR (direction = 'debit' AND balance_after = balance_before - amount)
  )
);
CREATE INDEX IF NOT EXISTS idx_wallet_ledger_wallet_created
  ON public.wallet_ledger(wallet_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallet_ledger_user_created
  ON public.wallet_ledger(user_id, created_at DESC);
CREATE OR REPLACE FUNCTION public.prevent_wallet_ledger_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  RAISE EXCEPTION 'wallet_ledger is append-only; % operations are prohibited.', TG_OP;
END;
$$;
REVOKE ALL ON FUNCTION public.prevent_wallet_ledger_mutation() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.prevent_wallet_ledger_mutation() FROM anon;
DROP TRIGGER IF EXISTS trg_wallet_ledger_immutable ON public.wallet_ledger;
CREATE TRIGGER trg_wallet_ledger_immutable
  BEFORE UPDATE OR DELETE ON public.wallet_ledger
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_wallet_ledger_mutation();
-- ----------------------------------------------------------------------------
-- 3. Payments (Verification disabled in Phase 3; no automatic wallet credit)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_number TEXT NOT NULL UNIQUE,
  order_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'UPI_QR',
  payment_reference TEXT NOT NULL CHECK (char_length(trim(payment_reference)) >= 6),
  receipt_storage_path TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    verification_status IN ('pending', 'approved', 'rejected')
  ),
  admin_remarks TEXT,
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_payments_order_owner
    FOREIGN KEY (order_id, user_id)
    REFERENCES public.orders(id, user_id)
    ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_payments_user_status
  ON public.payments(user_id, verification_status);
-- Prevent duplicate active/approved UTR references across the platform
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_active_reference
  ON public.payments ((lower(trim(payment_reference))))
  WHERE verification_status IN ('pending', 'approved');
DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
-- ----------------------------------------------------------------------------
-- 4. Withdrawal Requests (Foundation only; no plaintext bank credentials)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.withdrawal_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  withdrawal_number TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  fee_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (fee_amount >= 0),
  net_amount NUMERIC(14,2) NOT NULL CHECK (
    net_amount > 0
    AND net_amount <= amount
    AND net_amount = amount - fee_amount
  ),
  payout_method TEXT NOT NULL CHECK (payout_method IN ('bank', 'upi')),
  payout_destination_ref TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'under_review', 'approved', 'rejected', 'processed')
  ),
  admin_remarks TEXT,
  processed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_user_status
  ON public.withdrawal_requests(user_id, status);
DROP TRIGGER IF EXISTS trg_withdrawal_requests_updated_at ON public.withdrawal_requests;
CREATE TRIGGER trg_withdrawal_requests_updated_at
  BEFORE UPDATE ON public.withdrawal_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
