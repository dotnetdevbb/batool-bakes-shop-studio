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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          description: string
          display_order: number
          id: string
          image_path: string | null
          is_active: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          display_order?: number
          id?: string
          image_path?: string | null
          is_active?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          display_order?: number
          id?: string
          image_path?: string | null
          is_active?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          created_at: string
          customer_name: string
          customer_phone: string
          delivery_address: string
          delivery_type: Database["public"]["Enums"]["delivery_type"]
          id: string
          items: NonNullable<Json>
          order_notes: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_name: string
          customer_phone?: string
          delivery_address?: string
          delivery_type?: Database["public"]["Enums"]["delivery_type"]
          id?: string
          items?: NonNullable<Json>
          order_notes?: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_name?: string
          customer_phone?: string
          delivery_address?: string
          delivery_type?: Database["public"]["Enums"]["delivery_type"]
          id?: string
          items?: NonNullable<Json>
          order_notes?: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          available_sizes: string[]
          category_id: string | null
          category_name: string
          compare_at_price: number | null
          created_at: string
          customization_options: NonNullable<Json>
          description: string
          flavours: string[]
          id: string
          image_paths: string[]
          is_active: boolean
          is_available: boolean
          is_bestseller: boolean
          is_featured: boolean
          is_new_arrival: boolean
          name: string
          price: number | null
          slug: string
          updated_at: string
          variants: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          available_sizes?: string[]
          category_id?: string | null
          category_name?: string
          compare_at_price?: number | null
          created_at?: string
          customization_options?: NonNullable<Json>
          description?: string
          flavours?: string[]
          id?: string
          image_paths?: string[]
          is_active?: boolean
          is_available?: boolean
          is_bestseller?: boolean
          is_featured?: boolean
          is_new_arrival?: boolean
          name: string
          price?: number | null
          slug: string
          updated_at?: string
          variants?: NonNullable<Json>
        }
        Update: {
          available_sizes?: string[]
          category_id?: string | null
          category_name?: string
          compare_at_price?: number | null
          created_at?: string
          customization_options?: NonNullable<Json>
          description?: string
          flavours?: string[]
          id?: string
          image_paths?: string[]
          is_active?: boolean
          is_available?: boolean
          is_bestseller?: boolean
          is_featured?: boolean
          is_new_arrival?: boolean
          name?: string
          price?: number | null
          slug?: string
          updated_at?: string
          variants?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          display_name: string
          preferences: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string
          preferences?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string
          preferences?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string
          content_fingerprint: string | null
          created_at: string
          customer_name: string
          id: string
          image_paths: string[]
          product_id: string | null
          product_name: string | null
          rating: number
          status: Database["public"]["Enums"]["review_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comment: string
          content_fingerprint?: never
          created_at?: string
          customer_name: string
          id?: string
          image_paths?: string[]
          product_id?: string | null
          product_name?: string | null
          rating: number
          status?: Database["public"]["Enums"]["review_status"]
          updated_at?: string
        }
        Update: {
          comment?: string
          content_fingerprint?: never
          created_at?: string
          customer_name?: string
          id?: string
          image_paths?: string[]
          product_id?: string | null
          product_name?: string | null
          rating?: number
          status?: Database["public"]["Enums"]["review_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          about_content: string
          about_image_path: string | null
          about_title: string
          address: string
          business_hours: NonNullable<Json>
          business_name: string
          contact_email: string
          contact_phone: string
          footer_text: string
          hero_description: string
          hero_heading: string
          hero_image_path: string | null
          id: number
          instagram_url: string
          logo_path: string | null
          tiktok_url: string
          updated_at: string
          whatsapp_number: string
        }
        ComputedFields: never
        Insert: {
          about_content?: string
          about_image_path?: string | null
          about_title?: string
          address?: string
          business_hours?: NonNullable<Json>
          business_name?: string
          contact_email?: string
          contact_phone?: string
          footer_text?: string
          hero_description?: string
          hero_heading?: string
          hero_image_path?: string | null
          id?: number
          instagram_url?: string
          logo_path?: string | null
          tiktok_url?: string
          updated_at?: string
          whatsapp_number?: string
        }
        Update: {
          about_content?: string
          about_image_path?: string | null
          about_title?: string
          address?: string
          business_hours?: NonNullable<Json>
          business_name?: string
          contact_email?: string
          contact_phone?: string
          footer_text?: string
          hero_description?: string
          hero_heading?: string
          hero_image_path?: string | null
          id?: number
          instagram_url?: string
          logo_path?: string | null
          tiktok_url?: string
          updated_at?: string
          whatsapp_number?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      storefront_settings: {
        Row: {
          about_content: string | null
          about_image_path: string | null
          about_title: string | null
          address: string | null
          business_hours: Json | null
          business_name: string | null
          contact_email: string | null
          contact_phone: string | null
          footer_text: string | null
          hero_description: string | null
          hero_heading: string | null
          hero_image_path: string | null
          instagram_url: string | null
          logo_path: string | null
          tiktok_url: string | null
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          about_content?: string | null
          about_image_path?: string | null
          about_title?: string | null
          address?: string | null
          business_hours?: Json | null
          business_name?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          footer_text?: string | null
          hero_description?: string | null
          hero_heading?: string | null
          hero_image_path?: string | null
          instagram_url?: string | null
          logo_path?: string | null
          tiktok_url?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          about_content?: string | null
          about_image_path?: string | null
          about_title?: string | null
          address?: string | null
          business_hours?: Json | null
          business_name?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          footer_text?: string | null
          hero_description?: string | null
          hero_heading?: string | null
          hero_image_path?: string | null
          instagram_url?: string | null
          logo_path?: string | null
          tiktok_url?: string | null
          whatsapp_number?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
      delivery_type: "pickup" | "delivery"
      order_status:
        | "pending"
        | "confirmed"
        | "preparing"
        | "ready"
        | "completed"
        | "cancelled"
      review_status: "pending" | "approved" | "rejected"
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
    Enums: {
      app_role: ["admin"],
      delivery_type: ["pickup", "delivery"],
      order_status: [
        "pending",
        "confirmed",
        "preparing",
        "ready",
        "completed",
        "cancelled",
      ],
      review_status: ["pending", "approved", "rejected"],
    },
  },
} as const
