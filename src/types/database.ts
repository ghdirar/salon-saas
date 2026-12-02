export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json }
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
  public: {
    Tables: {
      appointments: {
        Row: {
          cancel_token: string
          client_id: string
          created_at: string
          ends_at: string
          extra_service_ids: string[]
          id: string
          salon_id: string
          service_id: string
          source: Database['public']['Enums']['appointment_source']
          staff_id: string
          starts_at: string
          status: Database['public']['Enums']['appointment_status']
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancel_token?: string
          client_id: string
          created_at?: string
          ends_at: string
          extra_service_ids?: string[]
          id?: string
          salon_id: string
          service_id: string
          source?: Database['public']['Enums']['appointment_source']
          staff_id: string
          starts_at: string
          status?: Database['public']['Enums']['appointment_status']
          updated_at?: string
        }
        Update: {
          cancel_token?: string
          client_id?: string
          created_at?: string
          ends_at?: string
          extra_service_ids?: string[]
          id?: string
          salon_id?: string
          service_id?: string
          source?: Database['public']['Enums']['appointment_source']
          staff_id?: string
          starts_at?: string
          status?: Database['public']['Enums']['appointment_status']
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'appointments_client_id_fkey'
            columns: ['client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'appointments_salon_id_fkey'
            columns: ['salon_id']
            isOneToOne: false
            referencedRelation: 'salons'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'appointments_service_id_fkey'
            columns: ['service_id']
            isOneToOne: false
            referencedRelation: 'services'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'appointments_staff_id_fkey'
            columns: ['staff_id']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      clients: {
        Row: {
          created_at: string
          id: string
          name: string
          no_show_count: number
          notes: string | null
          phone: string
          salon_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          no_show_count?: number
          notes?: string | null
          phone: string
          salon_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          no_show_count?: number
          notes?: string | null
          phone?: string
          salon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'clients_salon_id_fkey'
            columns: ['salon_id']
            isOneToOne: false
            referencedRelation: 'salons'
            referencedColumns: ['id']
          },
        ]
      }
      message_templates: {
        Row: {
          body_template: string
          channel: Database['public']['Enums']['message_channel']
          event: Database['public']['Enums']['message_event']
          id: string
          language: string
          salon_id: string
        }
        ComputedFields: never
        Insert: {
          body_template: string
          channel?: Database['public']['Enums']['message_channel']
          event: Database['public']['Enums']['message_event']
          id?: string
          language?: string
          salon_id: string
        }
        Update: {
          body_template?: string
          channel?: Database['public']['Enums']['message_channel']
          event?: Database['public']['Enums']['message_event']
          id?: string
          language?: string
          salon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'message_templates_salon_id_fkey'
            columns: ['salon_id']
            isOneToOne: false
            referencedRelation: 'salons'
            referencedColumns: ['id']
          },
        ]
      }
      notifications: {
        Row: {
          appointment_id: string | null
          created_at: string
          id: string
          is_read: boolean
          message: string
          salon_id: string
          type: Database['public']['Enums']['notification_type']
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          salon_id: string
          type: Database['public']['Enums']['notification_type']
        }
        Update: {
          appointment_id?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          salon_id?: string
          type?: Database['public']['Enums']['notification_type']
        }
        Relationships: [
          {
            foreignKeyName: 'notifications_appointment_id_fkey'
            columns: ['appointment_id']
            isOneToOne: false
            referencedRelation: 'appointments'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'notifications_salon_id_fkey'
            columns: ['salon_id']
            isOneToOne: false
            referencedRelation: 'salons'
            referencedColumns: ['id']
          },
        ]
      }
      salon_closures: {
        Row: {
          end_at: string
          id: string
          reason: string | null
          salon_id: string
          start_at: string
        }
        ComputedFields: never
        Insert: {
          end_at: string
          id?: string
          reason?: string | null
          salon_id: string
          start_at: string
        }
        Update: {
          end_at?: string
          id?: string
          reason?: string | null
          salon_id?: string
          start_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'salon_closures_salon_id_fkey'
            columns: ['salon_id']
            isOneToOne: false
            referencedRelation: 'salons'
            referencedColumns: ['id']
          },
        ]
      }
      salon_members: {
        Row: {
          created_at: string
          id: string
          role: Database['public']['Enums']['salon_member_role']
          salon_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database['public']['Enums']['salon_member_role']
          salon_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database['public']['Enums']['salon_member_role']
          salon_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'salon_members_salon_id_fkey'
            columns: ['salon_id']
            isOneToOne: false
            referencedRelation: 'salons'
            referencedColumns: ['id']
          },
        ]
      }
      salon_opening_hours: {
        Row: {
          close_time: string | null
          id: string
          is_closed: boolean
          open_time: string | null
          salon_id: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          close_time?: string | null
          id?: string
          is_closed?: boolean
          open_time?: string | null
          salon_id: string
          weekday: number
        }
        Update: {
          close_time?: string | null
          id?: string
          is_closed?: boolean
          open_time?: string | null
          salon_id?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: 'salon_opening_hours_salon_id_fkey'
            columns: ['salon_id']
            isOneToOne: false
            referencedRelation: 'salons'
            referencedColumns: ['id']
          },
        ]
      }
      salons: {
        Row: {
          address: string | null
          cancellation_window_hours: number
          confirmation_mode: Database['public']['Enums']['confirmation_mode']
          created_at: string
          id: string
          logo_url: string | null
          min_booking_notice_minutes: number
          name: string
          phone: string | null
          primary_color: string
          salon_type: Database['public']['Enums']['salon_type']
          slug: string
          status: Database['public']['Enums']['salon_status']
          subscription_paid_until: string | null
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          cancellation_window_hours?: number
          confirmation_mode?: Database['public']['Enums']['confirmation_mode']
          created_at?: string
          id?: string
          logo_url?: string | null
          min_booking_notice_minutes?: number
          name: string
          phone?: string | null
          primary_color?: string
          salon_type?: Database['public']['Enums']['salon_type']
          slug: string
          status?: Database['public']['Enums']['salon_status']
          subscription_paid_until?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          cancellation_window_hours?: number
          confirmation_mode?: Database['public']['Enums']['confirmation_mode']
          created_at?: string
          id?: string
          logo_url?: string | null
          min_booking_notice_minutes?: number
          name?: string
          phone?: string | null
          primary_color?: string
          salon_type?: Database['public']['Enums']['salon_type']
          slug?: string
          status?: Database['public']['Enums']['salon_status']
          subscription_paid_until?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          active: boolean
          category: string | null
          created_at: string
          duration_minutes: number
          id: string
          name: string
          price_da: number
          salon_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string | null
          created_at?: string
          duration_minutes: number
          id?: string
          name: string
          price_da: number
          salon_id: string
        }
        Update: {
          active?: boolean
          category?: string | null
          created_at?: string
          duration_minutes?: number
          id?: string
          name?: string
          price_da?: number
          salon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'services_salon_id_fkey'
            columns: ['salon_id']
            isOneToOne: false
            referencedRelation: 'salons'
            referencedColumns: ['id']
          },
        ]
      }
      staff: {
        Row: {
          active: boolean
          created_at: string
          display_name: string
          id: string
          salon_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          display_name: string
          id?: string
          salon_id: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          display_name?: string
          id?: string
          salon_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'staff_salon_id_fkey'
            columns: ['salon_id']
            isOneToOne: false
            referencedRelation: 'salons'
            referencedColumns: ['id']
          },
        ]
      }
      staff_services: {
        Row: {
          service_id: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          service_id: string
          staff_id: string
        }
        Update: {
          service_id?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'staff_services_service_id_fkey'
            columns: ['service_id']
            isOneToOne: false
            referencedRelation: 'services'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'staff_services_staff_id_fkey'
            columns: ['staff_id']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      staff_time_off: {
        Row: {
          end_at: string
          id: string
          reason: string | null
          staff_id: string
          start_at: string
        }
        ComputedFields: never
        Insert: {
          end_at: string
          id?: string
          reason?: string | null
          staff_id: string
          start_at: string
        }
        Update: {
          end_at?: string
          id?: string
          reason?: string | null
          staff_id?: string
          start_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'staff_time_off_staff_id_fkey'
            columns: ['staff_id']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      staff_working_hours: {
        Row: {
          end_time: string
          id: string
          staff_id: string
          start_time: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          end_time: string
          id?: string
          staff_id: string
          start_time: string
          weekday: number
        }
        Update: {
          end_time?: string
          id?: string
          staff_id?: string
          start_time?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: 'staff_working_hours_staff_id_fkey'
            columns: ['staff_id']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      subscriptions: {
        Row: {
          amount_da: number | null
          created_at: string
          id: string
          note: string | null
          paid_until: string
          salon_id: string
        }
        ComputedFields: never
        Insert: {
          amount_da?: number | null
          created_at?: string
          id?: string
          note?: string | null
          paid_until: string
          salon_id: string
        }
        Update: {
          amount_da?: number | null
          created_at?: string
          id?: string
          note?: string | null
          paid_until?: string
          salon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'subscriptions_salon_id_fkey'
            columns: ['salon_id']
            isOneToOne: false
            referencedRelation: 'salons'
            referencedColumns: ['id']
          },
        ]
      }
      super_admins: {
        Row: {
          user_id: string
        }
        ComputedFields: never
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assign_salon_owner: {
        Args: {
          p_owner_email: string
          p_role?: Database['public']['Enums']['salon_member_role']
          p_salon_id: string
        }
        Returns: undefined
      }
      cancel_booking_by_token: { Args: { p_token: string }; Returns: boolean }
      create_public_booking: {
        Args: {
          p_client_name: string
          p_client_phone: string
          p_date: string
          p_honeypot?: string
          p_service_ids: string[]
          p_slot_start: string
          p_slug: string
          p_staff_id?: string
        }
        Returns: Json
      }
      create_salon: {
        Args: {
          p_name: string
          p_owner_user_id?: string
          p_salon_type: Database['public']['Enums']['salon_type']
          p_slug: string
          p_subscription_months?: number
        }
        Returns: {
          address: string | null
          cancellation_window_hours: number
          confirmation_mode: Database['public']['Enums']['confirmation_mode']
          created_at: string
          id: string
          logo_url: string | null
          min_booking_notice_minutes: number
          name: string
          phone: string | null
          primary_color: string
          salon_type: Database['public']['Enums']['salon_type']
          slug: string
          status: Database['public']['Enums']['salon_status']
          subscription_paid_until: string | null
          timezone: string
          updated_at: string
        }
        SetofOptions: {
          from: '*'
          to: 'salons'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_available_slots: {
        Args: { p_date: string; p_salon_id: string; p_service_id: string; p_staff_id?: string }
        Returns: {
          slot_end: string
          slot_start: string
          staff_id: string
        }[]
      }
      get_available_slots_multi: {
        Args: { p_date: string; p_salon_id: string; p_service_ids: string[]; p_staff_id?: string }
        Returns: {
          slot_end: string
          slot_start: string
          staff_id: string
        }[]
      }
      get_booking_by_token: { Args: { p_token: string }; Returns: Json }
      get_public_salon: { Args: { p_slug: string }; Returns: Json }
      is_salon_member: { Args: { p_salon_id: string }; Returns: boolean }
      is_salon_writable: { Args: { p_salon_id: string }; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      keepalive_ping: { Args: Record<PropertyKey, never>; Returns: boolean }
      my_memberships: {
        Args: Record<PropertyKey, never>
        Returns: {
          role: Database['public']['Enums']['salon_member_role']
          salon_id: string
          salon_name: string
          salon_slug: string
        }[]
      }
      reschedule_booking_by_token: {
        Args: { p_new_date: string; p_new_start: string; p_token: string }
        Returns: Json
      }
      salon_role: {
        Args: { p_salon_id: string }
        Returns: Database['public']['Enums']['salon_member_role']
      }
      seed_new_salon: {
        Args: { p_salon_id: string; p_salon_type: Database['public']['Enums']['salon_type'] }
        Returns: undefined
      }
      set_salon_status: {
        Args: { p_salon_id: string; p_status: Database['public']['Enums']['salon_status'] }
        Returns: {
          address: string | null
          cancellation_window_hours: number
          confirmation_mode: Database['public']['Enums']['confirmation_mode']
          created_at: string
          id: string
          logo_url: string | null
          min_booking_notice_minutes: number
          name: string
          phone: string | null
          primary_color: string
          salon_type: Database['public']['Enums']['salon_type']
          slug: string
          status: Database['public']['Enums']['salon_status']
          subscription_paid_until: string | null
          timezone: string
          updated_at: string
        }
        SetofOptions: {
          from: '*'
          to: 'salons'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_salon_subscription: {
        Args: { p_paid_until: string; p_salon_id: string }
        Returns: {
          address: string | null
          cancellation_window_hours: number
          confirmation_mode: Database['public']['Enums']['confirmation_mode']
          created_at: string
          id: string
          logo_url: string | null
          min_booking_notice_minutes: number
          name: string
          phone: string | null
          primary_color: string
          salon_type: Database['public']['Enums']['salon_type']
          slug: string
          status: Database['public']['Enums']['salon_status']
          subscription_paid_until: string | null
          timezone: string
          updated_at: string
        }
        SetofOptions: {
          from: '*'
          to: 'salons'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      test_as: { Args: { p_user_id: string }; Returns: undefined }
    }
    Enums: {
      appointment_source: 'public' | 'manual'
      appointment_status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'
      confirmation_mode: 'automatic' | 'manual'
      message_channel: 'whatsapp' | 'sms'
      message_event: 'reminder' | 'confirmation'
      notification_type: 'new_booking' | 'cancelled' | 'rescheduled'
      salon_member_role: 'owner' | 'staff' | 'reception'
      salon_status: 'active' | 'suspended'
      salon_type: 'femmes' | 'hommes' | 'mixte' | 'barbier'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      appointment_source: ['public', 'manual'],
      appointment_status: ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'],
      confirmation_mode: ['automatic', 'manual'],
      message_channel: ['whatsapp', 'sms'],
      message_event: ['reminder', 'confirmation'],
      notification_type: ['new_booking', 'cancelled', 'rescheduled'],
      salon_member_role: ['owner', 'staff', 'reception'],
      salon_status: ['active', 'suspended'],
      salon_type: ['femmes', 'hommes', 'mixte', 'barbier'],
    },
  },
} as const
