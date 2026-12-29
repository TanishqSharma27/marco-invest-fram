-- ============================================================================
-- Migration 0001: Core Identity, Profiles, Admin RBAC & Helpers
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at = pg_catalog.now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM anon;
-- ----------------------------------------------------------------------------
-- 1. User Profiles (1:1 with auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL CHECK (char_length(trim(username)) BETWEEN 2 AND 60),
  avatar_url TEXT,
  referral_code TEXT NOT NULL UNIQUE CHECK (char_length(trim(referral_code)) BETWEEN 4 AND 24),
  referred_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_profiles_no_self_referral CHECK (referred_by IS DISTINCT FROM id)
);
CREATE INDEX IF NOT EXISTS idx_profiles_referred_by ON public.profiles(referred_by);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(status);
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
-- ----------------------------------------------------------------------------
-- 2. Admin Memberships (RBAC linked to auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'manager', 'support')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_memberships_role_status
  ON public.admin_memberships(role, status);
DROP TRIGGER IF EXISTS trg_admin_memberships_updated_at ON public.admin_memberships;
CREATE TRIGGER trg_admin_memberships_updated_at
  BEFORE UPDATE ON public.admin_memberships
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
-- ----------------------------------------------------------------------------
-- 3. Secure Admin Role Helper Functions
-- ----------------------------------------------------------------------------
-- Bind directly to auth.uid() so authenticated callers cannot probe arbitrary
-- user UUIDs for admin status via PostgREST RPC.
CREATE OR REPLACE FUNCTION public.current_user_has_admin_role(
  allowed_roles TEXT[]
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_memberships am
    WHERE am.user_id = (SELECT auth.uid())
      AND am.status = 'active'
      AND am.role = ANY (allowed_roles)
  );
$$;
CREATE OR REPLACE FUNCTION public.current_user_is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT public.current_user_has_admin_role(
    ARRAY['super_admin', 'manager', 'support']::TEXT[]
  );
$$;
REVOKE ALL ON FUNCTION public.current_user_has_admin_role(TEXT[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_user_has_admin_role(TEXT[]) FROM anon;
GRANT EXECUTE ON FUNCTION public.current_user_has_admin_role(TEXT[]) TO authenticated;
REVOKE ALL ON FUNCTION public.current_user_is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_user_is_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.current_user_is_admin() TO authenticated;
-- ----------------------------------------------------------------------------
-- 4. Safe Referral Network Lookup (up to 3 tiers, non-financial fields only)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_referral_network()
RETURNS TABLE (
  member_id UUID,
  username TEXT,
  referral_code TEXT,
  tier INTEGER,
  joined_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  WITH RECURSIVE tree AS (
    SELECT
      p.id,
      p.username,
      p.referral_code,
      1 AS tier,
      p.created_at
    FROM public.profiles p
    WHERE p.referred_by = (SELECT auth.uid())

    UNION ALL

    SELECT
      child.id,
      child.username,
      child.referral_code,
      t.tier + 1 AS tier,
      child.created_at
    FROM public.profiles child
    INNER JOIN tree t ON child.referred_by = t.id
    WHERE t.tier < 3
  )
  SELECT id, username, referral_code, tier, created_at
  FROM tree
  ORDER BY tier ASC, created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.get_referral_network() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_referral_network() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_referral_network() TO authenticated;
