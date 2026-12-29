-- ====================================================================
-- MARCO AI TOOLS — ENSURE service_role GRANTS ON PUBLIC TABLES
-- Allows server-side Next.js API routes & Server Components (which run
-- strictly server-side with SUPABASE_SERVICE_ROLE_KEY) to query tables
-- without affecting RLS or granting access to anon / authenticated.
-- ====================================================================

GRANT USAGE ON SCHEMA public TO service_role;

GRANT ALL ON TABLE
  public.profiles,
  public.admin_memberships,
  public.admin_audit_logs,
  public.ai_categories,
  public.ai_products,
  public.orders,
  public.subscriptions,
  public.payments,
  public.withdrawal_requests,
  public.wallet_accounts,
  public.wallet_ledger,
  public.notifications,
  public.notification_reads,
  public.support_tickets,
  public.support_messages,
  public.public_settings,
  public.private_settings,
  public.referral_commissions,
  public.lucky_spins,
  public.user_payout_accounts
TO service_role;
