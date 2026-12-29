export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          target_id: string | null
          target_table: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          target_id?: string | null
          target_table: string
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          target_id?: string | null
          target_table?: string
        }
        Relationships: []
      }
      admin_memberships: {
        Row: {
          created_at: string
          granted_by: string | null
          id: string
          role: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          id?: string
          role: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          id?: string
          role?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      ai_products: {
        Row: {
          ai_credits_bonus: number
          ai_model: string
          badge_text: string | null
          category_id: string
          created_at: string
          daily_income: number
          description: string
          duration_days: number
          features: NonNullable<Json>
          icon: string
          id: string
          image_url: string | null
          is_featured: boolean
          is_offer_plan: boolean
          is_popular: boolean
          name: string
          original_price: number | null
          plan_tier: string
          product_code: string
          purchase_limit: number
          short_description: string
          slug: string
          status: string
          subscription_price: number
          total_income: number
          updated_at: string
          usage_limits: string
        }
        ComputedFields: never
        Insert: {
          ai_credits_bonus?: number
          ai_model?: string
          badge_text?: string | null
          category_id: string
          created_at?: string
          daily_income?: number
          description: string
          duration_days?: number
          features?: NonNullable<Json>
          icon?: string
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_offer_plan?: boolean
          is_popular?: boolean
          name: string
          original_price?: number | null
          plan_tier?: string
          product_code: string
          purchase_limit?: number
          short_description: string
          slug: string
          status?: string
          subscription_price: number
          total_income?: number
          updated_at?: string
          usage_limits?: string
        }
        Update: {
          ai_credits_bonus?: number
          ai_model?: string
          badge_text?: string | null
          category_id?: string
          created_at?: string
          daily_income?: number
          description?: string
          duration_days?: number
          features?: NonNullable<Json>
          icon?: string
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_offer_plan?: boolean
          is_popular?: boolean
          name?: string
          original_price?: number | null
          plan_tier?: string
          product_code?: string
          purchase_limit?: number
          short_description?: string
          slug?: string
          status?: string
          subscription_price?: number
          total_income?: number
          updated_at?: string
          usage_limits?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "ai_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      lucky_spins: {
        Row: {
          created_at: string
          id: string
          prize_amount: number
          segment_index: number
          spun_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          prize_amount: number
          segment_index: number
          spun_date?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          prize_amount?: number
          segment_index?: number
          spun_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lucky_spins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_reads: {
        Row: {
          notification_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          notification_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          notification_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_reads_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          link_url: string | null
          message: string
          title: string
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          link_url?: string | null
          message: string
          title: string
          type?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          link_url?: string | null
          message?: string
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          amount: number
          created_at: string
          id: string
          notes: string | null
          order_number: string
          order_type: string
          payment_method: string
          product_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          notes?: string | null
          order_number: string
          order_type: string
          payment_method?: string
          product_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          notes?: string | null
          order_number?: string
          order_type?: string
          payment_method?: string
          product_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "ai_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          admin_remarks: string | null
          amount: number
          created_at: string
          id: string
          order_id: string
          payment_method: string
          payment_number: string
          payment_reference: string
          receipt_storage_path: string | null
          updated_at: string
          user_id: string
          verification_status: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          admin_remarks?: string | null
          amount: number
          created_at?: string
          id?: string
          order_id: string
          payment_method?: string
          payment_number: string
          payment_reference: string
          receipt_storage_path?: string | null
          updated_at?: string
          user_id: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          admin_remarks?: string | null
          amount?: number
          created_at?: string
          id?: string
          order_id?: string
          payment_method?: string
          payment_number?: string
          payment_reference?: string
          receipt_storage_path?: string | null
          updated_at?: string
          user_id?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_payments_order_owner"
            columns: ["order_id", "user_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      private_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          id: string
          last_login_at: string | null
          phone: string | null
          referral_code: string
          referred_by: string | null
          status: string
          updated_at: string
          username: string
          vip_level: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          id: string
          last_login_at?: string | null
          phone?: string | null
          referral_code: string
          referred_by?: string | null
          status?: string
          updated_at?: string
          username: string
          vip_level?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          last_login_at?: string | null
          phone?: string | null
          referral_code?: string
          referred_by?: string | null
          status?: string
          updated_at?: string
          username?: string
          vip_level?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      public_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      referral_commissions: {
        Row: {
          commission_amount: number
          commission_rate: number
          created_at: string
          id: string
          level: number
          order_id: string
          purchase_amount: number
          referee_id: string
          referrer_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          commission_amount: number
          commission_rate: number
          created_at?: string
          id?: string
          level: number
          order_id: string
          purchase_amount: number
          referee_id: string
          referrer_id: string
          status?: string
        }
        Update: {
          commission_amount?: number
          commission_rate?: number
          created_at?: string
          id?: string
          level?: number
          order_id?: string
          purchase_amount?: number
          referee_id?: string
          referrer_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_commissions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_commissions_referee_id_fkey"
            columns: ["referee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_commissions_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          daily_income: number
          days_credited: number
          expires_at: string
          id: string
          income_collected: number
          last_income_date: string | null
          order_id: string | null
          price_paid: number
          product_id: string
          starts_at: string
          status: string
          subscription_code: string
          total_income: number
          updated_at: string
          usage_count: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          daily_income?: number
          days_credited?: number
          expires_at: string
          id?: string
          income_collected?: number
          last_income_date?: string | null
          order_id?: string | null
          price_paid: number
          product_id: string
          starts_at: string
          status?: string
          subscription_code: string
          total_income?: number
          updated_at?: string
          usage_count?: number
          user_id: string
        }
        Update: {
          created_at?: string
          daily_income?: number
          days_credited?: number
          expires_at?: string
          id?: string
          income_collected?: number
          last_income_date?: string | null
          order_id?: string | null
          price_paid?: number
          product_id?: string
          starts_at?: string
          status?: string
          subscription_code?: string
          total_income?: number
          updated_at?: string
          usage_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "ai_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          sender_id: string
          sender_role: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          sender_id: string
          sender_role: string
          ticket_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          sender_id?: string
          sender_role?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          category: string
          created_at: string
          id: string
          status: string
          subject: string
          ticket_number: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          status?: string
          subject: string
          ticket_number: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          status?: string
          subject?: string
          ticket_number?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_payout_accounts: {
        Row: {
          account_fingerprint: string
          account_last4: string
          account_mask: string
          bank_name: string
          created_at: string
          holder_name: string
          id: string
          ifsc_code: string
          is_verified: boolean
          updated_at: string
          upi_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_fingerprint: string
          account_last4: string
          account_mask: string
          bank_name: string
          created_at?: string
          holder_name: string
          id?: string
          ifsc_code: string
          is_verified?: boolean
          updated_at?: string
          upi_id?: string | null
          user_id: string
        }
        Update: {
          account_fingerprint?: string
          account_last4?: string
          account_mask?: string
          bank_name?: string
          created_at?: string
          holder_name?: string
          id?: string
          ifsc_code?: string
          is_verified?: boolean
          updated_at?: string
          upi_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_payout_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_accounts: {
        Row: {
          ai_credits: number
          available_balance: number
          created_at: string
          currency_code: string
          id: string
          pending_balance: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_credits?: number
          available_balance?: number
          created_at?: string
          currency_code?: string
          id?: string
          pending_balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_credits?: number
          available_balance?: number
          created_at?: string
          currency_code?: string
          id?: string
          pending_balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_ledger: {
        Row: {
          amount: number
          balance_after: number
          balance_before: number
          created_at: string
          description: string
          direction: string
          entry_type: string
          id: string
          idempotency_key: string
          reference_id: string | null
          user_id: string
          wallet_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          balance_before: number
          created_at?: string
          description: string
          direction: string
          entry_type: string
          id?: string
          idempotency_key: string
          reference_id?: string | null
          user_id: string
          wallet_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          balance_before?: number
          created_at?: string
          description?: string
          direction?: string
          entry_type?: string
          id?: string
          idempotency_key?: string
          reference_id?: string | null
          user_id?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_wallet_ledger_wallet_owner"
            columns: ["wallet_id", "user_id"]
            isOneToOne: false
            referencedRelation: "wallet_accounts"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "wallet_ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      withdrawal_requests: {
        Row: {
          admin_remarks: string | null
          amount: number
          created_at: string
          fee_amount: number
          id: string
          net_amount: number
          payout_destination_ref: string | null
          payout_method: string
          processed_at: string | null
          processed_by: string | null
          status: string
          updated_at: string
          user_id: string
          withdrawal_number: string
        }
        ComputedFields: never
        Insert: {
          admin_remarks?: string | null
          amount: number
          created_at?: string
          fee_amount?: number
          id?: string
          net_amount: number
          payout_destination_ref?: string | null
          payout_method: string
          processed_at?: string | null
          processed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
          withdrawal_number: string
        }
        Update: {
          admin_remarks?: string | null
          amount?: number
          created_at?: string
          fee_amount?: number
          id?: string
          net_amount?: number
          payout_destination_ref?: string | null
          payout_method?: string
          processed_at?: string | null
          processed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          withdrawal_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "withdrawal_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_adjust_wallet: {
        Args: {
          p_amount: number
          p_description: string
          p_direction: string
          p_idempotency_key: string
          p_target_user_id: string
        }
        Returns: Json
      }
      admin_reject_withdrawal_request: {
        Args: { p_reason?: string; p_withdrawal_id: string }
        Returns: Json
      }
      approve_manual_payment: {
        Args: { p_admin_remarks?: string; p_payment_id: string }
        Returns: Json
      }
      bootstrap_first_super_admin: {
        Args: { p_user_id: string }
        Returns: string
      }
      current_user_has_admin_role: {
        Args: { allowed_roles: string[] }
        Returns: boolean
      }
      current_user_is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      get_public_setting_text: {
        Args: { p_default?: string; p_key: string }
        Returns: string
      }
      get_referral_network: {
        Args: Record<PropertyKey, never>
        Returns: {
          joined_at: string
          member_id: string
          referral_code: string
          tier: number
          username: string
        }[]
      }
      process_daily_income: { Args: { p_user_id: string }; Returns: number }
      purchase_ai_product: {
        Args: { p_product_id: string; p_user_id: string }
        Returns: Json
      }
      reject_manual_payment: {
        Args: { p_admin_remarks: string; p_payment_id: string }
        Returns: Json
      }
      spin_lucky_wheel: { Args: { p_user_id: string }; Returns: Json }
      submit_withdrawal_request: {
        Args: {
          p_amount: number
          p_payout_destination_ref: string
          p_payout_method: string
          p_user_id: string
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
