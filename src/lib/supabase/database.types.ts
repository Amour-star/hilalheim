export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: { Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json }; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          diff: Json | null;
          entity: string;
          entity_id: string | null;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          diff?: Json | null;
          entity: string;
          entity_id?: string | null;
          id?: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          diff?: Json | null;
          entity?: string;
          entity_id?: string | null;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          description: NonNullable<Json>;
          id: string;
          is_active: boolean;
          name: NonNullable<Json>;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: NonNullable<Json>;
          id?: string;
          is_active?: boolean;
          name: NonNullable<Json>;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: NonNullable<Json>;
          id?: string;
          is_active?: boolean;
          name?: NonNullable<Json>;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      checkout_snapshots: {
        Row: {
          consumed_at: string | null;
          created_at: string;
          expires_at: string;
          id: string;
          items: NonNullable<Json>;
          locale: string;
          shipping_rate_id: string | null;
          stripe_checkout_session_id: string | null;
          subtotal_cents: number;
          withdrawal_waiver_accepted_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          consumed_at?: string | null;
          created_at?: string;
          expires_at?: string;
          id?: string;
          items: NonNullable<Json>;
          locale?: string;
          shipping_rate_id?: string | null;
          stripe_checkout_session_id?: string | null;
          subtotal_cents: number;
          withdrawal_waiver_accepted_at?: string | null;
        };
        Update: {
          consumed_at?: string | null;
          created_at?: string;
          expires_at?: string;
          id?: string;
          items?: NonNullable<Json>;
          locale?: string;
          shipping_rate_id?: string | null;
          stripe_checkout_session_id?: string | null;
          subtotal_cents?: number;
          withdrawal_waiver_accepted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "checkout_snapshots_shipping_rate_id_fkey";
            columns: ["shipping_rate_id"];
            isOneToOne: false;
            referencedRelation: "shipping_rates";
            referencedColumns: ["id"];
          },
        ];
      };
      discount_codes: {
        Row: {
          amount_off_cents: number | null;
          code: string;
          created_at: string;
          id: string;
          is_active: boolean;
          max_redemptions: number | null;
          percent_off: number | null;
          stripe_coupon_id: string | null;
          stripe_promotion_code_id: string | null;
          times_redeemed: number;
          updated_at: string;
          valid_until: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount_off_cents?: number | null;
          code: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          max_redemptions?: number | null;
          percent_off?: number | null;
          stripe_coupon_id?: string | null;
          stripe_promotion_code_id?: string | null;
          times_redeemed?: number;
          updated_at?: string;
          valid_until?: string | null;
        };
        Update: {
          amount_off_cents?: number | null;
          code?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          max_redemptions?: number | null;
          percent_off?: number | null;
          stripe_coupon_id?: string | null;
          stripe_promotion_code_id?: string | null;
          times_redeemed?: number;
          updated_at?: string;
          valid_until?: string | null;
        };
        Relationships: [];
      };
      newsletter_subscribers: {
        Row: {
          confirm_sent_at: string | null;
          confirm_token_hash: string | null;
          confirmed_at: string | null;
          created_at: string;
          email: string;
          id: string;
          locale: string;
          source: string | null;
          unsubscribed_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          confirm_sent_at?: string | null;
          confirm_token_hash?: string | null;
          confirmed_at?: string | null;
          created_at?: string;
          email: string;
          id?: string;
          locale?: string;
          source?: string | null;
          unsubscribed_at?: string | null;
        };
        Update: {
          confirm_sent_at?: string | null;
          confirm_token_hash?: string | null;
          confirmed_at?: string | null;
          created_at?: string;
          email?: string;
          id?: string;
          locale?: string;
          source?: string | null;
          unsubscribed_at?: string | null;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          created_at: string;
          fulfillment_error: string | null;
          fulfillment_provider: string;
          fulfillment_status: string;
          id: string;
          order_id: string;
          personalization: Json | null;
          print_file_path: string | null;
          product_id: string | null;
          provider_order_id: string | null;
          quantity: number;
          title_snapshot: NonNullable<Json>;
          unit_price_cents: number;
          updated_at: string;
          variant_id: string | null;
          variant_snapshot: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          fulfillment_error?: string | null;
          fulfillment_provider: string;
          fulfillment_status?: string;
          id?: string;
          order_id: string;
          personalization?: Json | null;
          print_file_path?: string | null;
          product_id?: string | null;
          provider_order_id?: string | null;
          quantity: number;
          title_snapshot: NonNullable<Json>;
          unit_price_cents: number;
          updated_at?: string;
          variant_id?: string | null;
          variant_snapshot: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          fulfillment_error?: string | null;
          fulfillment_provider?: string;
          fulfillment_status?: string;
          id?: string;
          order_id?: string;
          personalization?: Json | null;
          print_file_path?: string | null;
          product_id?: string | null;
          provider_order_id?: string | null;
          quantity?: number;
          title_snapshot?: NonNullable<Json>;
          unit_price_cents?: number;
          updated_at?: string;
          variant_id?: string | null;
          variant_snapshot?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      order_number_counters: {
        Row: {
          last_value: number;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          last_value?: number;
          year: number;
        };
        Update: {
          last_value?: number;
          year?: number;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          billing_address: Json | null;
          checkout_snapshot_id: string | null;
          confirmation_email_sent_at: string | null;
          created_at: string;
          currency: string;
          customer_name: string | null;
          discount_cents: number;
          email: string;
          has_stock_conflict: boolean;
          id: string;
          locale: string;
          notes_internal: string | null;
          order_number: string;
          paid_at: string | null;
          phone: string | null;
          shipped_at: string | null;
          shipping_address: Json | null;
          shipping_cents: number;
          status: string;
          stripe_checkout_session_id: string;
          stripe_invoice_id: string | null;
          stripe_payment_intent_id: string | null;
          subtotal_cents: number;
          tax_cents: number;
          terms_accepted_at: string | null;
          total_cents: number;
          tracking_carrier: string | null;
          tracking_number: string | null;
          updated_at: string;
          vat_mode: string;
          vat_rate: number;
          withdrawal_waiver_accepted_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          billing_address?: Json | null;
          checkout_snapshot_id?: string | null;
          confirmation_email_sent_at?: string | null;
          created_at?: string;
          currency?: string;
          customer_name?: string | null;
          discount_cents?: number;
          email: string;
          has_stock_conflict?: boolean;
          id?: string;
          locale?: string;
          notes_internal?: string | null;
          order_number?: string;
          paid_at?: string | null;
          phone?: string | null;
          shipped_at?: string | null;
          shipping_address?: Json | null;
          shipping_cents?: number;
          status?: string;
          stripe_checkout_session_id: string;
          stripe_invoice_id?: string | null;
          stripe_payment_intent_id?: string | null;
          subtotal_cents?: number;
          tax_cents?: number;
          terms_accepted_at?: string | null;
          total_cents?: number;
          tracking_carrier?: string | null;
          tracking_number?: string | null;
          updated_at?: string;
          vat_mode?: string;
          vat_rate?: number;
          withdrawal_waiver_accepted_at?: string | null;
        };
        Update: {
          billing_address?: Json | null;
          checkout_snapshot_id?: string | null;
          confirmation_email_sent_at?: string | null;
          created_at?: string;
          currency?: string;
          customer_name?: string | null;
          discount_cents?: number;
          email?: string;
          has_stock_conflict?: boolean;
          id?: string;
          locale?: string;
          notes_internal?: string | null;
          order_number?: string;
          paid_at?: string | null;
          phone?: string | null;
          shipped_at?: string | null;
          shipping_address?: Json | null;
          shipping_cents?: number;
          status?: string;
          stripe_checkout_session_id?: string;
          stripe_invoice_id?: string | null;
          stripe_payment_intent_id?: string | null;
          subtotal_cents?: number;
          tax_cents?: number;
          terms_accepted_at?: string | null;
          total_cents?: number;
          tracking_carrier?: string | null;
          tracking_number?: string | null;
          updated_at?: string;
          vat_mode?: string;
          vat_rate?: number;
          withdrawal_waiver_accepted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "orders_checkout_snapshot_id_fkey";
            columns: ["checkout_snapshot_id"];
            isOneToOne: false;
            referencedRelation: "checkout_snapshots";
            referencedColumns: ["id"];
          },
        ];
      };
      product_images: {
        Row: {
          alt: NonNullable<Json>;
          created_at: string;
          id: string;
          product_id: string;
          sort_order: number;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          alt?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          product_id: string;
          sort_order?: number;
          storage_path: string;
        };
        Update: {
          alt?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          product_id?: string;
          sort_order?: number;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_variants: {
        Row: {
          compare_at_price_cents: number | null;
          created_at: string;
          currency: string;
          fulfillment_provider: string;
          id: string;
          is_active: boolean;
          name: NonNullable<Json>;
          price_cents: number;
          product_id: string;
          provider_product_uid: string | null;
          sku: string;
          sort_order: number;
          stock: number | null;
          updated_at: string;
          weight_grams: number;
        };
        ComputedFields: never;
        Insert: {
          compare_at_price_cents?: number | null;
          created_at?: string;
          currency?: string;
          fulfillment_provider?: string;
          id?: string;
          is_active?: boolean;
          name: NonNullable<Json>;
          price_cents: number;
          product_id: string;
          provider_product_uid?: string | null;
          sku: string;
          sort_order?: number;
          stock?: number | null;
          updated_at?: string;
          weight_grams?: number;
        };
        Update: {
          compare_at_price_cents?: number | null;
          created_at?: string;
          currency?: string;
          fulfillment_provider?: string;
          id?: string;
          is_active?: boolean;
          name?: NonNullable<Json>;
          price_cents?: number;
          product_id?: string;
          provider_product_uid?: string | null;
          sku?: string;
          sort_order?: number;
          stock?: number | null;
          updated_at?: string;
          weight_grams?: number;
        };
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          category_id: string | null;
          created_at: string;
          delivery_time_text: NonNullable<Json>;
          description: NonNullable<Json>;
          gpsr_manufacturer: string;
          gpsr_responsible_person: string | null;
          gpsr_safety_info: NonNullable<Json>;
          id: string;
          is_featured: boolean;
          is_personalized: boolean;
          personalization_config: NonNullable<Json>;
          season_tag: string | null;
          seo_description: NonNullable<Json>;
          seo_title: NonNullable<Json>;
          slug: string;
          status: string;
          subtitle: NonNullable<Json>;
          title: NonNullable<Json>;
          updated_at: string;
          visible_from: string | null;
          visible_until: string | null;
        };
        ComputedFields: never;
        Insert: {
          category_id?: string | null;
          created_at?: string;
          delivery_time_text?: NonNullable<Json>;
          description?: NonNullable<Json>;
          gpsr_manufacturer?: string;
          gpsr_responsible_person?: string | null;
          gpsr_safety_info?: NonNullable<Json>;
          id?: string;
          is_featured?: boolean;
          is_personalized?: boolean;
          personalization_config?: NonNullable<Json>;
          season_tag?: string | null;
          seo_description?: NonNullable<Json>;
          seo_title?: NonNullable<Json>;
          slug: string;
          status?: string;
          subtitle?: NonNullable<Json>;
          title: NonNullable<Json>;
          updated_at?: string;
          visible_from?: string | null;
          visible_until?: string | null;
        };
        Update: {
          category_id?: string | null;
          created_at?: string;
          delivery_time_text?: NonNullable<Json>;
          description?: NonNullable<Json>;
          gpsr_manufacturer?: string;
          gpsr_responsible_person?: string | null;
          gpsr_safety_info?: NonNullable<Json>;
          id?: string;
          is_featured?: boolean;
          is_personalized?: boolean;
          personalization_config?: NonNullable<Json>;
          season_tag?: string | null;
          seo_description?: NonNullable<Json>;
          seo_title?: NonNullable<Json>;
          slug?: string;
          status?: string;
          subtitle?: NonNullable<Json>;
          title?: NonNullable<Json>;
          updated_at?: string;
          visible_from?: string | null;
          visible_until?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          role: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          id: string;
          role?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          role?: string;
        };
        Relationships: [];
      };
      rate_limits: {
        Row: {
          count: number;
          key: string;
          window_start: string;
        };
        ComputedFields: never;
        Insert: {
          count?: number;
          key: string;
          window_start: string;
        };
        Update: {
          count?: number;
          key?: string;
          window_start?: string;
        };
        Relationships: [];
      };
      settings: {
        Row: {
          announcement_bar: NonNullable<Json>;
          brand_story_body: NonNullable<Json>;
          brand_story_title: NonNullable<Json>;
          contact_email: string | null;
          contact_phone: string | null;
          favicon_path: string | null;
          footer_text: NonNullable<Json>;
          hero_image_path: string | null;
          hero_subtitle: NonNullable<Json>;
          hero_title: NonNullable<Json>;
          id: number;
          impressum: NonNullable<Json>;
          instagram_url: string | null;
          logo_path: string | null;
          low_stock_threshold: number;
          maintenance_mode: boolean;
          order_email_bcc: string | null;
          pinterest_url: string | null;
          privacy_policy: NonNullable<Json>;
          shipping_info: NonNullable<Json>;
          shop_name: string;
          tagline: NonNullable<Json>;
          terms: NonNullable<Json>;
          theme: NonNullable<Json>;
          tiktok_url: string | null;
          updated_at: string;
          vat_mode: string;
          vat_rate: number;
          withdrawal_policy: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          announcement_bar?: NonNullable<Json>;
          brand_story_body?: NonNullable<Json>;
          brand_story_title?: NonNullable<Json>;
          contact_email?: string | null;
          contact_phone?: string | null;
          favicon_path?: string | null;
          footer_text?: NonNullable<Json>;
          hero_image_path?: string | null;
          hero_subtitle?: NonNullable<Json>;
          hero_title?: NonNullable<Json>;
          id?: number;
          impressum?: NonNullable<Json>;
          instagram_url?: string | null;
          logo_path?: string | null;
          low_stock_threshold?: number;
          maintenance_mode?: boolean;
          order_email_bcc?: string | null;
          pinterest_url?: string | null;
          privacy_policy?: NonNullable<Json>;
          shipping_info?: NonNullable<Json>;
          shop_name?: string;
          tagline?: NonNullable<Json>;
          terms?: NonNullable<Json>;
          theme?: NonNullable<Json>;
          tiktok_url?: string | null;
          updated_at?: string;
          vat_mode?: string;
          vat_rate?: number;
          withdrawal_policy?: NonNullable<Json>;
        };
        Update: {
          announcement_bar?: NonNullable<Json>;
          brand_story_body?: NonNullable<Json>;
          brand_story_title?: NonNullable<Json>;
          contact_email?: string | null;
          contact_phone?: string | null;
          favicon_path?: string | null;
          footer_text?: NonNullable<Json>;
          hero_image_path?: string | null;
          hero_subtitle?: NonNullable<Json>;
          hero_title?: NonNullable<Json>;
          id?: number;
          impressum?: NonNullable<Json>;
          instagram_url?: string | null;
          logo_path?: string | null;
          low_stock_threshold?: number;
          maintenance_mode?: boolean;
          order_email_bcc?: string | null;
          pinterest_url?: string | null;
          privacy_policy?: NonNullable<Json>;
          shipping_info?: NonNullable<Json>;
          shop_name?: string;
          tagline?: NonNullable<Json>;
          terms?: NonNullable<Json>;
          theme?: NonNullable<Json>;
          tiktok_url?: string | null;
          updated_at?: string;
          vat_mode?: string;
          vat_rate?: number;
          withdrawal_policy?: NonNullable<Json>;
        };
        Relationships: [];
      };
      shipping_rates: {
        Row: {
          countries: string[];
          created_at: string;
          free_from_cents: number | null;
          id: string;
          is_active: boolean;
          max_days: number;
          min_days: number;
          name: NonNullable<Json>;
          price_cents: number;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          countries?: string[];
          created_at?: string;
          free_from_cents?: number | null;
          id?: string;
          is_active?: boolean;
          max_days: number;
          min_days: number;
          name: NonNullable<Json>;
          price_cents: number;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          countries?: string[];
          created_at?: string;
          free_from_cents?: number | null;
          id?: string;
          is_active?: boolean;
          max_days?: number;
          min_days?: number;
          name?: NonNullable<Json>;
          price_cents?: number;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      public_settings: {
        Row: {
          announcement_bar: NonNullable<Json>;
          brand_story_body: NonNullable<Json>;
          brand_story_title: NonNullable<Json>;
          contact_email: string | null;
          contact_phone: string | null;
          favicon_path: string | null;
          footer_text: NonNullable<Json>;
          hero_image_path: string | null;
          hero_subtitle: NonNullable<Json>;
          hero_title: NonNullable<Json>;
          id: number;
          impressum: NonNullable<Json>;
          instagram_url: string | null;
          logo_path: string | null;
          maintenance_mode: boolean;
          pinterest_url: string | null;
          privacy_policy: NonNullable<Json>;
          shipping_info: NonNullable<Json>;
          shop_name: string;
          tagline: NonNullable<Json>;
          terms: NonNullable<Json>;
          theme: NonNullable<Json>;
          tiktok_url: string | null;
          updated_at: string;
          vat_mode: string;
          vat_rate: number;
          withdrawal_policy: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          announcement_bar?: Json | null;
          brand_story_body?: Json | null;
          brand_story_title?: Json | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          favicon_path?: string | null;
          footer_text?: Json | null;
          hero_image_path?: string | null;
          hero_subtitle?: Json | null;
          hero_title?: Json | null;
          id?: number | null;
          impressum?: Json | null;
          instagram_url?: string | null;
          logo_path?: string | null;
          maintenance_mode?: boolean | null;
          pinterest_url?: string | null;
          privacy_policy?: Json | null;
          shipping_info?: Json | null;
          shop_name?: string | null;
          tagline?: Json | null;
          terms?: Json | null;
          theme?: Json | null;
          tiktok_url?: string | null;
          updated_at?: string | null;
          vat_mode?: string | null;
          vat_rate?: number | null;
          withdrawal_policy?: Json | null;
        };
        Update: {
          announcement_bar?: Json | null;
          brand_story_body?: Json | null;
          brand_story_title?: Json | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          favicon_path?: string | null;
          footer_text?: Json | null;
          hero_image_path?: string | null;
          hero_subtitle?: Json | null;
          hero_title?: Json | null;
          id?: number | null;
          impressum?: Json | null;
          instagram_url?: string | null;
          logo_path?: string | null;
          maintenance_mode?: boolean | null;
          pinterest_url?: string | null;
          privacy_policy?: Json | null;
          shipping_info?: Json | null;
          shop_name?: string | null;
          tagline?: Json | null;
          terms?: Json | null;
          theme?: Json | null;
          tiktok_url?: string | null;
          updated_at?: string | null;
          vat_mode?: string | null;
          vat_rate?: number | null;
          withdrawal_policy?: Json | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      check_rate_limit: { Args: { p_key: string; p_limit: number; p_window_seconds: number }; Returns: boolean };
      create_order_from_checkout: {
        Args: { p_items: Json; p_order: Json };
        Returns: {
          created: boolean;
          order_id: string;
        }[];
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_localized_text: { Args: { require_de?: boolean; value: Json }; Returns: boolean };
      mark_order_paid: { Args: { p_order_id: string; p_payment_intent_id?: string }; Returns: boolean };
      next_order_number: { Args: Record<PropertyKey, never>; Returns: string };
      product_is_public: { Args: { p_product_id: string }; Returns: boolean };
      shop_today: { Args: Record<PropertyKey, never>; Returns: string };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
