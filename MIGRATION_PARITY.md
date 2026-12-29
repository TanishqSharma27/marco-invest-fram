# Marco AI Tools — PHP to Next.js Migration Parity Checklist

## Authorized Changes Only
1. **Technology Stack**: PHP + MySQL → Next.js App Router (TypeScript + Tailwind CSS) + Supabase PostgreSQL & Auth.
2. **Brand Color Theme**: Primary Green (`#2BFB76`) and White (`#FFFFFF`), preserving layout, typography, spacing, cards, navigation, icons, images, and original copy.

## Discrepancies Found in Source & Preserved Runtime Behavior
1. **Withdrawal Fee Percentage**:
   - `README.md` mentions `5%`, and `admin/settings.php` fallback defaults to `5` (`min_withdrawal` fallback `150`).
   - **Executable runtime source (`database.sql` seed + `withdraw.php` fallback)**: `withdrawal_fee_pct = '10'` (10%) and `min_withdrawal = '120'` (₹120).
   - **Migrated behavior**: Uses the executable runtime defaults (`10%` fee, `₹120` min withdrawal), configurable from `/admin/settings`.
2. **Minimum Recharge Amount**: `250` (₹250) in `database.sql`, `recharge.php`, and `admin/upi-settings.php`.
3. **3-Level Referral Commission Rates**: Level 1 = `10%`, Level 2 = `3%`, Level 3 = `1%` (`database.sql` + `config/config.php` `credit_referral_commissions`).
4. **Daily Income Rules**: Computed once per calendar day elapsed (`today - starts_at::date`), capped at `duration_days`, automatically settled via PostgreSQL RPC `process_daily_income(p_user_id)` on authenticated user fetch. Marks subscription `expired` once `days_credited >= duration_days`.
5. **Lucky Spin Segments & Weights**:
   - Segments: `[200, 250, 300, 350, 400, 250, 300, 200]`
   - Weights (sum = 100): `[25, 20, 15, 10, 5, 10, 10, 5]`
   - Eligibility: at least 1 `active` subscription and 0 spins on `CURRENT_DATE` (enforced atomically with `UNIQUE (user_id, spun_date)` and RPC `spin_lucky_wheel`).
6. **Accounts / Legacy Data**: Per migration rules, no demo accounts, legacy password hashes, or old PHP database user rows were imported.

## Customer Page Parity Matrix

| Original PHP File | Next.js Route | Component / API | DB Tables / RPCs | Status |
| :--- | :--- | :--- | :--- | :--- |
| `index.php` | `/` | `src/app/page.tsx`, `HomeDashboardClient.tsx`, `/api/products/buy` | `ai_categories`, `ai_products`, `subscriptions`, `purchase_ai_product` | Implemented |
| `login.php` | `/login` | `src/app/login/page.tsx`, `/api/auth/login` | Supabase Auth (phone+password), `users` | Implemented |
| `register.php` | `/register` | `src/app/register/page.tsx`, `/api/auth/register` | Supabase Auth, `users`, `referral_codes`, `notifications` | Implemented |
| `logout.php` | `/api/auth/logout` | `src/app/api/auth/logout/route.ts` | Supabase Auth | Implemented |
| `products.php` | `/products` | `src/app/products/page.tsx` | `ai_categories`, `ai_products`, `subscriptions` | Implemented |
| `product-details.php` | `/product-details` | `src/app/product-details/page.tsx`, `ProductSubscribeButton.tsx` | `ai_products`, `purchase_ai_product` | Implemented |
| `plans.php` | `/plans` | `src/app/plans/page.tsx` | `ai_products` | Implemented |
| `my-modules.php` | `/my-modules` | `src/app/my-modules/page.tsx`, `MyModulesClient.tsx` | `subscriptions`, `ai_products` + AI Generator sandbox | Implemented |
| `recharge.php` | `/recharge` | `src/app/recharge/page.tsx`, `RechargeClient.tsx`, `/api/recharge` | `orders`, `payments`, `notifications`, `website_settings` | Implemented |
| `payment-history.php` | `/payment-history` | `src/app/payment-history/page.tsx` | `payments`, `orders` | Implemented |
| `withdraw.php` | `/withdraw` | `src/app/withdraw/page.tsx`, `WithdrawClient.tsx`, `/api/withdraw` | `bank_details`, `withdrawals`, `submit_withdrawal` | Implemented |
| `bank-details.php` | `/bank-details` | `src/app/bank-details/page.tsx`, `BankDetailsClient.tsx`, `/api/bank-details` | `bank_details` | Implemented |
| `referral.php` | `/referral` | `src/app/referral/page.tsx`, `ReferralClient.tsx` | `users`, `website_settings` | Implemented |
| `team.php` | `/team` | `src/app/team/page.tsx` | `users`, `subscriptions`, `payments`, `withdrawals`, `referral_commissions` | Implemented |
| `profile.php` | `/profile` | `src/app/profile/page.tsx`, `ProfileClient.tsx`, `/api/profile/password` | `users`, `notifications`, Supabase Auth | Implemented |
| `profit.php` | `/profit` | `src/app/profit/page.tsx` | `transactions` | Implemented |
| `notifications.php` | `/notifications` | `src/app/notifications/page.tsx`, `/api/notifications/mark-read` | `notifications` | Implemented |
| `support.php` | `/support` | `src/app/support/page.tsx`, `SupportClient.tsx`, `/api/support` | `support_tickets`, `website_settings` | Implemented |
| `spin.php` | `/spin` | `src/app/spin/page.tsx`, `SpinClient.tsx`, `/api/spin` | `subscriptions`, `lucky_spins`, `spin_lucky_wheel` | Implemented |

## Admin Page Parity Matrix

| Original PHP File | Next.js Route | Component / API | DB Tables / RPCs | Status |
| :--- | :--- | :--- | :--- | :--- |
| `admin/login.php` | `/admin/login` | `src/app/admin/login/page.tsx`, `/api/admin/login` | `admin_users`, Supabase Auth | Implemented |
| `admin/logout.php` | `/api/auth/logout` | `AdminShell.tsx` | Supabase Auth | Implemented |
| `admin/change-password.php` | `/admin/change-password` | `src/app/admin/change-password/page.tsx`, `/api/admin/change-password` | `admin_users`, Supabase Auth | Implemented |
| `admin/index.php` | `/admin` | `src/app/admin/page.tsx` | `users`, `payments`, `subscriptions`, `withdrawals` | Implemented |
| `admin/payments.php` | `/admin/payments` | `AdminPaymentsClient.tsx`, `/api/admin/payments` | `payments`, `orders`, `admin_approve_payment` | Implemented |
| `admin/withdrawals.php` | `/admin/withdrawals` | `AdminWithdrawalsClient.tsx`, `/api/admin/withdrawals` | `withdrawals`, `admin_reject_withdrawal` | Implemented |
| `admin/users.php` | `/admin/users` | `AdminUsersClient.tsx`, `/api/admin/users` | `users`, `admin_adjust_balance` | Implemented |
| `admin/products.php` | `/admin/products` | `AdminProductsClient.tsx`, `/api/admin/products` | `ai_products`, `ai_categories` | Implemented |
| `admin/categories.php` | `/admin/categories` | `AdminCategoriesClient.tsx`, `/api/admin/categories` | `ai_categories` | Implemented |
| `admin/subscriptions.php` | `/admin/subscriptions` | `AdminSubscriptionsClient.tsx`, `/api/admin/subscriptions` | `subscriptions` | Implemented |
| `admin/upi-settings.php` | `/admin/upi-settings` | `AdminUpiSettingsClient.tsx`, `/api/admin/settings` | `website_settings` | Implemented |
| `admin/referrals.php` | `/admin/referrals` | `AdminReferralsClient.tsx`, `/api/admin/settings` | `website_settings`, `users` | Implemented |
| `admin/transactions.php` | `/admin/transactions` | `src/app/admin/transactions/page.tsx` | `transactions` | Implemented |
| `admin/notifications.php` | `/admin/notifications` | `AdminNotificationsClient.tsx`, `/api/admin/notifications` | `notifications`, `users` | Implemented |
| `admin/support.php` | `/admin/support` | `AdminSupportClient.tsx`, `/api/admin/support` | `support_tickets`, `notifications` | Implemented |
| `admin/settings.php` | `/admin/settings` | `AdminSettingsClient.tsx`, `/api/admin/settings` | `website_settings` | Implemented |
| `admin/reports.php` | `/admin/reports` | `src/app/admin/reports/page.tsx` | All 16 tables row counts | Implemented |

## Required Owner Configuration to Go Live
1. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
   - `NEXT_PUBLIC_APP_URL`
2. Apply `supabase/migrations/20261228000000_marco_ai_tools_schema.sql` to your Supabase PostgreSQL database.
3. Enable Phone Auth provider in Supabase Auth (for customer mobile + password login) and Email Auth provider (for admin accounts).
4. Create your first `super_admin` user in Supabase Auth, then insert a matching row in `public.admin_users` with `must_change_password = true`.
5. Configure your real merchant UPI ID and display name in `/admin/upi-settings`.
