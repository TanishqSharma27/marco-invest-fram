-- ====================================================================
-- MARCO AI TOOLS — FIX PERMISSION DENIED ON public.profiles
-- Smallest safe additive migration: grants SELECT to authenticated role
-- while keeping RLS enabled and restricted to own row (or active admin).
-- ====================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.profiles FROM anon;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND cmd = 'SELECT'
      AND policyname = 'Users read own profile'
  ) THEN
    CREATE POLICY "Users read own profile"
      ON public.profiles
      FOR SELECT
      TO authenticated
      USING (id = auth.uid() OR public.current_user_is_admin());
  END IF;
END $$;
