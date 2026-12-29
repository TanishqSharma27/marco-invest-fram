export interface UserRow {
  id: string;
  username: string;
  email: string;
  phone: string;
  balance: number;
  ai_credits: number;
  total_earnings: number;
  total_withdrawn: number;
  referral_code: string;
  referred_by: string | null;
  vip_level: string;
  status: string;
  avatar: string;
  created_at: string;
  updated_at: string;
}

export interface AdminUserRow {
  id: string;
  user_id: string;
  username: string;
  email: string;
  role: string;
  status: string;
  must_change_password: boolean;
}

export interface AiCategoryRow {
  id: string;
  name: string;
  slug: string;
  icon: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  status: "active" | "inactive";
  created_at: string;
  product_count?: number;
}

export interface AiProductRow {
  id: string;
  product_code: string;
  slug: string;
  name: string;
  ai_model: string;
  plan_tier: "normal" | "vip";
  category_id: string;
  category_name?: string | null;
  category_slug?: string | null;
  icon: string;
  image_url: string | null;
  badge_text: string | null;
  short_desc: string;
  description: string;
  features: string[];
  subscription_price: number;
  original_price: number | null;
  daily_income: number;
  total_income: number;
  duration_days: number;
  purchase_limit: number;
  usage_limits: string;
  ai_credits_bonus: number;
  is_offer_plan: boolean;
  is_featured: boolean;
  is_popular: boolean;
  status: string;
  created_at: string;
}

export interface SubscriptionRow {
  id: string;
  subscription_code: string;
  user_id: string;
  product_id: string;
  order_id: string | null;
  price_paid: number;
  daily_income: number;
  total_income: number;
  income_collected: number;
  days_credited: number;
  last_income_date: string | null;
  starts_at: string;
  expires_at: string;
  usage_count: number;
  status: string;
  created_at: string;
  product_name?: string;
  ai_model?: string;
  product_code?: string;
  icon?: string;
  duration_days?: number;
  usage_limits?: string;
  username?: string;
  phone?: string;
}

export interface PaymentRow {
  id: string;
  payment_number: string;
  order_id: string;
  user_id: string;
  amount: number;
  payment_method: string;
  utr_number: string;
  receipt_image: string | null;
  verification_status: string;
  admin_note: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  order_number?: string;
  item_type?: string;
  order_status?: string;
  username?: string;
  phone?: string;
}

export interface WithdrawalRow {
  id: string;
  withdrawal_number: string;
  user_id: string;
  amount: number;
  fee_amount: number;
  net_amount: number;
  payout_method: string;
  payout_destination_ref: string | null;
  status: string;
  admin_remarks: string | null;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string;
  username?: string;
  phone?: string;
}

export interface TransactionRow {
  id: string;
  transaction_number: string;
  user_id: string;
  type: string;
  direction: string;
  amount: number;
  balance_before: number;
  balance_after: number;
  description: string;
  reference_id: string | null;
  created_at: string;
  username?: string;
  phone?: string;
}

export interface NotificationRow {
  id: string;
  user_id: string | null;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  link_url: string | null;
  created_at: string;
  target_username?: string | null;
}

export interface BankDetailsRow {
  id: string;
  user_id: string;
  holder_name: string;
  bank_name: string;
  account_number: string;
  account_last4?: string;
  ifsc_code: string;
  upi_id: string | null;
  is_verified: boolean;
}

export interface SupportTicketRow {
  id: string;
  ticket_number: string;
  user_id: string;
  subject: string;
  category: string;
  message: string;
  admin_reply: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  username?: string;
  phone?: string;
}

export interface ReferralCommissionRow {
  id: string;
  referrer_id: string;
  referee_id: string;
  order_id: string;
  level: number;
  purchase_amount: number;
  commission_rate: number;
  commission_amount: number;
  status: string;
  created_at: string;
  referee_name?: string;
  referrer_name?: string;
  order_number?: string;
}
