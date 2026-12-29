-- ====================================================================
-- MARCO AI TOOLS — AUTOMATIC PROFILE CREATION FOR EMAIL+PASSWORD AUTH
-- Additive migration strictly after 20261228000700.
-- Does NOT disable RLS or grant unrestricted INSERT on public.profiles.
-- ====================================================================

-- Ensure contact phone column exists on profiles (non-auth contact info only)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone TEXT;

-- Ensure RLS stays enabled on profiles and wallet_accounts
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_accounts ENABLE ROW LEVEL SECURITY;

-- Secure trigger function: runs as SECURITY DEFINER when a new auth.users row is created
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_phone TEXT;
  v_ref_input TEXT;
  v_referred_by UUID := NULL;
  v_my_ref_code TEXT;
BEGIN
  v_full_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'username'), ''),
    NULLIF(SPLIT_PART(COALESCE(NEW.email, ''), '@', 1), ''),
    'Marco User'
  );
  v_phone := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'phone', NEW.phone, '')), '');
  v_ref_input := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'referral_code', '')), '');

  IF v_ref_input IS NOT NULL THEN
    SELECT id INTO v_referred_by
    FROM public.profiles
    WHERE referral_code = v_ref_input
    LIMIT 1;
  END IF;

  v_my_ref_code := 'MARCO' || UPPER(SUBSTRING(REPLACE(NEW.id::TEXT, '-', ''), 1, 6));

  -- Create profile idempotently
  INSERT INTO public.profiles (
    id, username, phone, referral_code, referred_by, status, avatar_url
  ) VALUES (
    NEW.id,
    LEFT(v_full_name, 60),
    v_phone,
    v_my_ref_code,
    v_referred_by,
    'active',
    '/assets/images/avatar-default.svg'
  )
  ON CONFLICT (id) DO UPDATE SET
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
    updated_at = NOW();

  -- Create wallet account idempotently with 500 complimentary AI credits
  INSERT INTO public.wallet_accounts (
    user_id, available_balance, pending_balance, ai_credits, currency_code
  ) VALUES (
    NEW.id, 0.00, 0.00, 500, 'INR'
  )
  ON CONFLICT (user_id) DO NOTHING;

  -- Send welcome notification once
  INSERT INTO public.notifications (user_id, title, message, type, link_url)
  SELECT
    NEW.id,
    '🎉 Welcome to Marco AI Tools!',
    'Your account has been registered with 500 complimentary AI Credits. Activate an AI model plan to start daily payouts.',
    'success',
    '/'
  WHERE NOT EXISTS (
    SELECT 1 FROM public.notifications
    WHERE user_id = NEW.id AND title = '🎉 Welcome to Marco AI Tools!'
  );

  RETURN NEW;
END;
$$;

-- Attach trigger cleanly to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created_marco ON auth.users;
CREATE TRIGGER on_auth_user_created_marco
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();
