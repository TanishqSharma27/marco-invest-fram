-- ============================================================================
-- Migration 0005: Row Level Security (RLS) & Private Receipt Storage Policies
-- ============================================================================

-- Protect immutable profile columns from self-escalation by non-super-admins
CREATE OR REPLACE FUNCTION public.guard_profile_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL
     AND NOT public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[]) THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.referral_code IS DISTINCT FROM OLD.referral_code
       OR NEW.referred_by IS DISTINCT FROM OLD.referred_by
       OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Unauthorized modification of protected profile fields.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_profile_update() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_profile_update() FROM anon;
DROP TRIGGER IF EXISTS trg_guard_profile_update ON public.profiles;
CREATE TRIGGER trg_guard_profile_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_update();
-- Prevent non-super-admin staff from modifying immutable ticket ownership/metadata
CREATE OR REPLACE FUNCTION public.guard_support_ticket_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL
     AND NOT public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[]) THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.ticket_number IS DISTINCT FROM OLD.ticket_number
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.subject IS DISTINCT FROM OLD.subject
       OR NEW.category IS DISTINCT FROM OLD.category
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Support staff may only update ticket status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_support_ticket_update() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_support_ticket_update() FROM anon;
DROP TRIGGER IF EXISTS trg_guard_support_ticket_update ON public.support_tickets;
CREATE TRIGGER trg_guard_support_ticket_update
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_support_ticket_update();
-- Enable RLS on all application tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
-- ----------------------------------------------------------------------------
-- 1. Profiles Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS profiles_select_own_or_admin ON public.profiles;
CREATE POLICY profiles_select_own_or_admin
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = id
    OR public.current_user_is_admin()
  );
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);
DROP POLICY IF EXISTS profiles_admin_manage ON public.profiles;
CREATE POLICY profiles_admin_manage
  ON public.profiles FOR ALL
  TO authenticated
  USING (public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[]))
  WITH CHECK (public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[]));
-- ----------------------------------------------------------------------------
-- 2. Admin Memberships Policies (Super Admin only; hidden from regular users)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS admin_memberships_super_admin_all ON public.admin_memberships;
CREATE POLICY admin_memberships_super_admin_all
  ON public.admin_memberships FOR ALL
  TO authenticated
  USING (public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[]))
  WITH CHECK (public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[]));
-- ----------------------------------------------------------------------------
-- 3. Catalog Policies (Split anon vs authenticated so anon never invokes helper)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS ai_categories_public_read ON public.ai_categories;
DROP POLICY IF EXISTS ai_categories_anon_read ON public.ai_categories;
CREATE POLICY ai_categories_anon_read
  ON public.ai_categories FOR SELECT
  TO anon
  USING (is_active = true);
DROP POLICY IF EXISTS ai_categories_authenticated_read ON public.ai_categories;
CREATE POLICY ai_categories_authenticated_read
  ON public.ai_categories FOR SELECT
  TO authenticated
  USING (
    is_active = true
    OR public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[])
  );
DROP POLICY IF EXISTS ai_categories_admin_write ON public.ai_categories;
CREATE POLICY ai_categories_admin_write
  ON public.ai_categories FOR ALL
  TO authenticated
  USING (public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[]))
  WITH CHECK (public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[]));
DROP POLICY IF EXISTS ai_products_public_read ON public.ai_products;
DROP POLICY IF EXISTS ai_products_anon_read ON public.ai_products;
CREATE POLICY ai_products_anon_read
  ON public.ai_products FOR SELECT
  TO anon
  USING (status = 'active');
DROP POLICY IF EXISTS ai_products_authenticated_read ON public.ai_products;
CREATE POLICY ai_products_authenticated_read
  ON public.ai_products FOR SELECT
  TO authenticated
  USING (
    status = 'active'
    OR public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[])
  );
DROP POLICY IF EXISTS ai_products_admin_write ON public.ai_products;
CREATE POLICY ai_products_admin_write
  ON public.ai_products FOR ALL
  TO authenticated
  USING (public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[]))
  WITH CHECK (public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[]));
-- ----------------------------------------------------------------------------
-- 4. Orders & Subscriptions Policies (Read-only to owner / manager / super_admin)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS orders_select_own_or_manager ON public.orders;
CREATE POLICY orders_select_own_or_manager
  ON public.orders FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[])
  );
DROP POLICY IF EXISTS subscriptions_select_own_or_manager ON public.subscriptions;
CREATE POLICY subscriptions_select_own_or_manager
  ON public.subscriptions FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[])
  );
-- ----------------------------------------------------------------------------
-- 5. Wallet & Ledger Policies (Owner read-only; no client writes)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS wallet_accounts_select_own_or_super_admin ON public.wallet_accounts;
CREATE POLICY wallet_accounts_select_own_or_super_admin
  ON public.wallet_accounts FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[])
  );
DROP POLICY IF EXISTS wallet_ledger_select_own_or_super_admin ON public.wallet_ledger;
CREATE POLICY wallet_ledger_select_own_or_super_admin
  ON public.wallet_ledger FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[])
  );
-- ----------------------------------------------------------------------------
-- 6. Payments Policies (No self-approval; amount/order/path strictly verified)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS payments_select_own_or_manager ON public.payments;
CREATE POLICY payments_select_own_or_manager
  ON public.payments FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[])
  );
DROP POLICY IF EXISTS payments_insert_own_pending ON public.payments;
CREATE POLICY payments_insert_own_pending
  ON public.payments FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND verification_status = 'pending'
    AND verified_by IS NULL
    AND verified_at IS NULL
    AND admin_remarks IS NULL
    AND (
      receipt_storage_path IS NULL
      OR (
        receipt_storage_path LIKE ((SELECT auth.uid())::TEXT || '/%')
        AND position('..' IN receipt_storage_path) = 0
      )
    )
    AND EXISTS (
      SELECT 1
      FROM public.orders o
      WHERE o.id = order_id
        AND o.user_id = (SELECT auth.uid())
        AND o.status = 'pending'
        AND o.amount = amount
    )
  );
-- ----------------------------------------------------------------------------
-- 7. Withdrawal Requests Policies (Owner / Super Admin read-only in Phase 3)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS withdrawal_requests_select_own_or_super_admin ON public.withdrawal_requests;
CREATE POLICY withdrawal_requests_select_own_or_super_admin
  ON public.withdrawal_requests FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[])
  );
-- ----------------------------------------------------------------------------
-- 8. Notifications & Per-User Read-State Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS notifications_select_own_or_global ON public.notifications;
CREATE POLICY notifications_select_own_or_global
  ON public.notifications FOR SELECT
  TO authenticated
  USING (
    user_id IS NULL
    OR user_id = (SELECT auth.uid())
    OR public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[])
  );
DROP POLICY IF EXISTS notifications_admin_write ON public.notifications;
CREATE POLICY notifications_admin_write
  ON public.notifications FOR ALL
  TO authenticated
  USING (public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[]))
  WITH CHECK (public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[]));
DROP POLICY IF EXISTS notification_reads_own_all ON public.notification_reads;
DROP POLICY IF EXISTS notification_reads_select_own ON public.notification_reads;
CREATE POLICY notification_reads_select_own
  ON public.notification_reads FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS notification_reads_insert_own ON public.notification_reads;
CREATE POLICY notification_reads_insert_own
  ON public.notification_reads FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1
      FROM public.notifications n
      WHERE n.id = notification_id
        AND (n.user_id IS NULL OR n.user_id = (SELECT auth.uid()))
    )
  );
DROP POLICY IF EXISTS notification_reads_delete_own ON public.notification_reads;
CREATE POLICY notification_reads_delete_own
  ON public.notification_reads FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);
-- ----------------------------------------------------------------------------
-- 9. Support Tickets & Messages Policies (Support role isolated from finance)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS support_tickets_select_own_or_staff ON public.support_tickets;
CREATE POLICY support_tickets_select_own_or_staff
  ON public.support_tickets FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR public.current_user_is_admin()
  );
DROP POLICY IF EXISTS support_tickets_insert_own ON public.support_tickets;
CREATE POLICY support_tickets_insert_own
  ON public.support_tickets FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND status = 'open'
  );
DROP POLICY IF EXISTS support_tickets_staff_update ON public.support_tickets;
CREATE POLICY support_tickets_staff_update
  ON public.support_tickets FOR UPDATE
  TO authenticated
  USING (public.current_user_is_admin())
  WITH CHECK (public.current_user_is_admin());
DROP POLICY IF EXISTS support_messages_select_own_or_staff ON public.support_messages;
CREATE POLICY support_messages_select_own_or_staff
  ON public.support_messages FOR SELECT
  TO authenticated
  USING (
    public.current_user_is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.support_tickets st
      WHERE st.id = ticket_id
        AND st.user_id = (SELECT auth.uid())
    )
  );
DROP POLICY IF EXISTS support_messages_insert_own ON public.support_messages;
CREATE POLICY support_messages_insert_own
  ON public.support_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = (SELECT auth.uid())
    AND (
      (
        sender_role = 'user'
        AND EXISTS (
          SELECT 1
          FROM public.support_tickets st
          WHERE st.id = ticket_id
            AND st.user_id = (SELECT auth.uid())
            AND st.status <> 'closed'
        )
      )
      OR (
        sender_role = 'staff'
        AND public.current_user_is_admin()
      )
    )
  );
-- ----------------------------------------------------------------------------
-- 10. Public Settings, Private Settings & Admin Audit Logs
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS public_settings_read ON public.public_settings;
CREATE POLICY public_settings_read
  ON public.public_settings FOR SELECT
  TO anon, authenticated
  USING (true);
DROP POLICY IF EXISTS public_settings_super_admin_write ON public.public_settings;
CREATE POLICY public_settings_super_admin_write
  ON public.public_settings FOR ALL
  TO authenticated
  USING (public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[]))
  WITH CHECK (public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[]));
DROP POLICY IF EXISTS private_settings_super_admin_only ON public.private_settings;
CREATE POLICY private_settings_super_admin_only
  ON public.private_settings FOR ALL
  TO authenticated
  USING (public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[]))
  WITH CHECK (public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[]));
DROP POLICY IF EXISTS admin_audit_logs_super_admin_read ON public.admin_audit_logs;
CREATE POLICY admin_audit_logs_super_admin_read
  ON public.admin_audit_logs FOR SELECT
  TO authenticated
  USING (public.current_user_has_admin_role(ARRAY['super_admin']::TEXT[]));
-- ----------------------------------------------------------------------------
-- 11. Private Storage Bucket for Payment Receipts
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'payment-receipts',
  'payment-receipts',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
DROP POLICY IF EXISTS payment_receipts_insert_own ON storage.objects;
CREATE POLICY payment_receipts_insert_own
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'payment-receipts'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
    AND position('..' IN name) = 0
  );
DROP POLICY IF EXISTS payment_receipts_select_own_or_manager ON storage.objects;
CREATE POLICY payment_receipts_select_own_or_manager
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'payment-receipts'
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
      OR public.current_user_has_admin_role(ARRAY['super_admin', 'manager']::TEXT[])
    )
  );
