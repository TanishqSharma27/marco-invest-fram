-- ============================================================================
-- Migration 0002: AI Catalog, Orders & Subscriptions
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. AI Categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  slug TEXT NOT NULL UNIQUE CHECK (char_length(trim(slug)) BETWEEN 2 AND 80),
  icon TEXT NOT NULL DEFAULT 'sparkles',
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ai_categories_active_sort
  ON public.ai_categories(is_active, sort_order);
DROP TRIGGER IF EXISTS trg_ai_categories_updated_at ON public.ai_categories;
CREATE TRIGGER trg_ai_categories_updated_at
  BEFORE UPDATE ON public.ai_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
-- ----------------------------------------------------------------------------
-- 2. AI Products (No daily_income / guaranteed ROI fields)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_code TEXT NOT NULL UNIQUE,
  category_id UUID NOT NULL REFERENCES public.ai_categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  slug TEXT NOT NULL UNIQUE,
  short_description TEXT NOT NULL,
  description TEXT NOT NULL,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  subscription_price NUMERIC(14,2) NOT NULL CHECK (subscription_price >= 0),
  original_price NUMERIC(14,2) CHECK (original_price IS NULL OR original_price >= 0),
  duration_days INTEGER NOT NULL DEFAULT 30 CHECK (duration_days > 0),
  purchase_limit INTEGER NOT NULL DEFAULT 10 CHECK (purchase_limit > 0),
  usage_limits TEXT NOT NULL DEFAULT 'Standard Workspace Quota',
  ai_credits_bonus INTEGER NOT NULL DEFAULT 0 CHECK (ai_credits_bonus >= 0),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_popular BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ai_products_category_status
  ON public.ai_products(category_id, status);
DROP TRIGGER IF EXISTS trg_ai_products_updated_at ON public.ai_products;
CREATE TRIGGER trg_ai_products_updated_at
  BEFORE UPDATE ON public.ai_products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
-- ----------------------------------------------------------------------------
-- 3. Orders
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  order_type TEXT NOT NULL CHECK (order_type IN ('recharge', 'subscription')),
  product_id UUID REFERENCES public.ai_products(id) ON DELETE SET NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'UPI_QR',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled', 'failed')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_orders_subscription_product CHECK (
    (order_type = 'subscription' AND product_id IS NOT NULL)
    OR (order_type = 'recharge')
  ),
  CONSTRAINT uq_orders_id_user UNIQUE (id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_orders_user_status ON public.orders(user_id, status);
DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
-- ----------------------------------------------------------------------------
-- 4. Subscriptions (No automated income / ROI crediting fields)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_code TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  product_id UUID NOT NULL REFERENCES public.ai_products(id) ON DELETE RESTRICT,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  price_paid NUMERIC(14,2) NOT NULL CHECK (price_paid >= 0),
  starts_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  usage_count INTEGER NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_subscriptions_dates CHECK (expires_at > starts_at)
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_status
  ON public.subscriptions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_product
  ON public.subscriptions(product_id);
DROP TRIGGER IF EXISTS trg_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
