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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          is_read: boolean
          message: string
          name: string
          sender_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_read?: boolean
          message: string
          name: string
          sender_hash: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean
          message?: string
          name?: string
          sender_hash?: string
        }
        Relationships: []
      }
      ai_conversations: {
        Row: {
          id: string
          messages: NonNullable<Json>
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          messages?: NonNullable<Json>
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          messages?: NonNullable<Json>
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_library_files: {
        Row: {
          created_at: string
          id: string
          name: string
          path: string
          size: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          path: string
          size?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          path?: string
          size?: number
          user_id?: string
        }
        Relationships: []
      }
      aleem_bookings: {
        Row: {
          created_at: string
          id: string
          name: string
          phone: string
          plot_title: string
          price: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          phone: string
          plot_title?: string
          price?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          phone?: string
          plot_title?: string
          price?: string
        }
        Relationships: []
      }
      aleem_site_state: {
        Row: {
          id: string
          state: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id: string
          state: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          id?: string
          state?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      aleem1_leads: {
        Row: {
          city: string
          created_at: string
          id: string
          interest: string
          msg: string
          name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          id?: string
          interest?: string
          msg?: string
          name: string
          phone: string
        }
        Update: {
          city?: string
          created_at?: string
          id?: string
          interest?: string
          msg?: string
          name?: string
          phone?: string
        }
        Relationships: []
      }
      aleem1_site: {
        Row: {
          id: string
          pin_hash: string | null
          state: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id: string
          pin_hash?: string | null
          state?: Json | null
          updated_at?: string
        }
        Update: {
          id?: string
          pin_hash?: string | null
          state?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      builder_sites: {
        Row: {
          created_at: string
          id: string
          is_published: boolean | null
          options: NonNullable<Json>
          published_html: string | null
          slug: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_published?: never
          options: NonNullable<Json>
          published_html?: string | null
          slug?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_published?: never
          options?: NonNullable<Json>
          published_html?: string | null
          slug?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      channel_overrides: {
        Row: {
          category: string | null
          channel_id: string
          description: string | null
          hidden: boolean
          logo: string | null
          name: string | null
          stream_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          channel_id: string
          description?: string | null
          hidden?: boolean
          logo?: string | null
          name?: string | null
          stream_url?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          channel_id?: string
          description?: string | null
          hidden?: boolean
          logo?: string | null
          name?: string | null
          stream_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      channel_schedules: {
        Row: {
          channel_id: string
          created_at: string
          ends_at: string | null
          id: string
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          created_at?: string
          ends_at?: string | null
          id?: string
          starts_at: string
          title: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          starts_at?: string
          title?: string
        }
        Relationships: []
      }
      chat_bans: {
        Row: {
          created_at: string
          kind: string
          name: string
          reason: string
          until: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kind?: string
          name: string
          reason?: string
          until?: string | null
        }
        Update: {
          created_at?: string
          kind?: string
          name?: string
          reason?: string
          until?: string | null
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          body: string
          created_at: string
          display_name: string
          id: string
          room_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          display_name?: string
          id?: string
          room_id?: string | null
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          display_name?: string
          id?: string
          room_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_reactions: {
        Row: {
          count: number
          emoji: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          emoji: string
        }
        Update: {
          count?: number
          emoji?: string
        }
        Relationships: []
      }
      chat_room_moves: {
        Row: {
          moved_at: string
          name: string
          room_id: string | null
        }
        ComputedFields: never
        Insert: {
          moved_at?: string
          name: string
          room_id?: string | null
        }
        Update: {
          moved_at?: string
          name?: string
          room_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_room_moves_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_rooms: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      code_access_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decision_hash: string
          device_hash: string
          email: string
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decision_hash: string
          device_hash: string
          email: string
          id?: string
          status?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decision_hash?: string
          device_hash?: string
          email?: string
          id?: string
          status?: string
        }
        Relationships: []
      }
      code_projects: {
        Row: {
          created_at: string
          files: NonNullable<Json>
          id: string
          name: string
          published_at: string | null
          published_html: string | null
          published_slug: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          files: NonNullable<Json>
          id?: string
          name: string
          published_at?: string | null
          published_html?: string | null
          published_slug?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          files?: NonNullable<Json>
          id?: string
          name?: string
          published_at?: string | null
          published_html?: string | null
          published_slug?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      custom_channels: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          logo: string
          name: string
          stream_url: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string
          id: string
          logo?: string
          name: string
          stream_url: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          logo?: string
          name?: string
          stream_url?: string
        }
        Relationships: []
      }
      custom_movies: {
        Row: {
          created_at: string
          description: string
          id: string
          title: string
          youtube_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          title: string
          youtube_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          title?: string
          youtube_id?: string
        }
        Relationships: []
      }
      hidden_movies: {
        Row: {
          created_at: string
          movie_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          movie_id: string
        }
        Update: {
          created_at?: string
          movie_id?: string
        }
        Relationships: []
      }
      library_pin_attempts: {
        Row: {
          failed_count: number
          locked_until: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          failed_count?: number
          locked_until?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          failed_count?: number
          locked_until?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      member_library_sessions: {
        Row: {
          entered_at: string
          session_id: string
          unlocked: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          entered_at?: string
          session_id: string
          unlocked?: boolean
          user_id: string
        }
        Update: {
          entered_at?: string
          session_id?: string
          unlocked?: boolean
          user_id?: string
        }
        Relationships: []
      }
      private_call_rooms: {
        Row: {
          created_at: string
          creator_hash: string
          ended: boolean
          expires_at: string
          guest_hash: string | null
          host_hash: string
          id: string
          invite_hash: string
          sequence: number
          signals: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_hash: string
          ended?: boolean
          expires_at?: string
          guest_hash?: string | null
          host_hash: string
          id: string
          invite_hash: string
          sequence?: number
          signals?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          creator_hash?: string
          ended?: boolean
          expires_at?: string
          guest_hash?: string | null
          host_hash?: string
          id?: string
          invite_hash?: string
          sequence?: number
          signals?: NonNullable<Json>
        }
        Relationships: []
      }
      private_settings: {
        Row: {
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          value: string
        }
        Update: {
          key?: string
          value?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          last_login_at: string | null
          library_approved: boolean
          suspended: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          last_login_at?: string | null
          library_approved?: boolean
          suspended?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          last_login_at?: string | null
          library_approved?: boolean
          suspended?: boolean
          user_id?: string
        }
        Relationships: []
      }
      short_links: {
        Row: {
          clicks: number
          code: string
          created_at: string
          id: string
          target_url: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          code: string
          created_at?: string
          id?: string
          target_url: string
        }
        Update: {
          clicks?: number
          code?: string
          created_at?: string
          id?: string
          target_url?: string
        }
        Relationships: []
      }
      sign_in_attempts: {
        Row: {
          attempts: number
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          attempts: number
          key: string
          window_start?: string
        }
        Update: {
          attempts?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      site_content_revision: {
        Row: {
          id: string
          revision: number
        }
        ComputedFields: never
        Insert: {
          id: string
          revision?: number
        }
        Update: {
          id?: string
          revision?: number
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      studio_chats: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      studio_files: {
        Row: {
          chat_id: string | null
          created_at: string
          id: string
          mime: string
          name: string
          path: string
          size: number
          status: string
          summary: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chat_id?: string | null
          created_at?: string
          id?: string
          mime?: string
          name: string
          path: string
          size?: number
          status?: string
          summary?: string
          user_id: string
        }
        Update: {
          chat_id?: string | null
          created_at?: string
          id?: string
          mime?: string
          name?: string
          path?: string
          size?: number
          status?: string
          summary?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_files_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "studio_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_messages: {
        Row: {
          chat_id: string
          content: string
          created_at: string
          file_ids: string[]
          id: string
          role: string
          user_id: string
          version_id: string | null
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          content?: string
          created_at?: string
          file_ids?: string[]
          id?: string
          role: string
          user_id: string
          version_id?: string | null
        }
        Update: {
          chat_id?: string
          content?: string
          created_at?: string
          file_ids?: string[]
          id?: string
          role?: string
          user_id?: string
          version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "studio_messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "studio_chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_messages_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "studio_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_versions: {
        Row: {
          chat_id: string
          created_at: string
          files: NonNullable<Json>
          id: string
          number: number
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          created_at?: string
          files?: NonNullable<Json>
          id?: string
          number: number
          title?: string
          user_id: string
        }
        Update: {
          chat_id?: string
          created_at?: string
          files?: NonNullable<Json>
          id?: string
          number?: number
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_versions_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "studio_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_requests: {
        Row: {
          account_name: string
          amount: number | null
          created_at: string
          duration: string
          id: string
          payment: string
          phone: string
          receipt_name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          account_name: string
          amount?: number | null
          created_at?: string
          duration: string
          id?: string
          payment?: string
          phone: string
          receipt_name?: string
          status?: string
        }
        Update: {
          account_name?: string
          amount?: number | null
          created_at?: string
          duration?: string
          id?: string
          payment?: string
          phone?: string
          receipt_name?: string
          status?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_chat_reaction: { Args: { p_emoji: string }; Returns: number }
      admin_set_library_approved: {
        Args: { p_approved: boolean; p_user: string }
        Returns: boolean
      }
      admin_set_library_pin: { Args: { p_pin: string }; Returns: boolean }
      admin_set_member_suspended: {
        Args: { p_suspended: boolean; p_user: string }
        Returns: boolean
      }
      ai_member_active: { Args: Record<PropertyKey, never>; Returns: boolean }
      claim_owner_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      create_chat_room: {
        Args: { p_name: string }
        Returns: {
          created_at: string
          created_by: string | null
          id: string
          name: string
        }
        SetofOptions: {
          from: "*"
          to: "chat_rooms"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ensure_member_profile: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      get_my_chat_ban: {
        Args: { p_name?: string }
        Returns: {
          kind: string
          name: string
          until: string
        }[]
      }
      get_my_room_move: {
        Args: { p_name?: string }
        Returns: {
          moved_at: string
          room_id: string
        }[]
      }
      get_published_builder_site: { Args: { _slug: string }; Returns: string }
      get_published_code_site: { Args: { _slug: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      private_call_exchange: {
        Args: {
          p_action: string
          p_after?: number
          p_creator: string
          p_id: string
          p_invite: string
          p_payload?: Json
          p_token: string
        }
        Returns: Json
      }
      resolve_short_link: { Args: { _code: string }; Returns: string }
      return_sign_in_attempt: { Args: { _key: string }; Returns: undefined }
      save_builder_site: {
        Args: { _html: string; _id: string; _options: Json; _title: string }
        Returns: string
      }
      submit_ai_contact: {
        Args: {
          _email: string
          _message: string
          _name: string
          _sender_hash: string
        }
        Returns: undefined
      }
      take_sign_in_attempt: {
        Args: { _key: string; _limit: number; _window: string }
        Returns: boolean
      }
      unlock_member_library: { Args: { p_pin: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
