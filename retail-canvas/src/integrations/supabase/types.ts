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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          actor_id: string | null
          actor_label: string | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: number
          ip_address: string | null
          metadata: Json
          organization_id: string | null
          summary: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          actor_label?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: number
          ip_address?: string | null
          metadata?: Json
          organization_id?: string | null
          summary?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_label?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: number
          ip_address?: string | null
          metadata?: Json
          organization_id?: string | null
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      broadcasts: {
        Row: {
          background_color: string
          broadcast_type: Database["public"]["Enums"]["broadcast_type"]
          created_at: string
          created_by: string | null
          deleted_at: string | null
          expires_at: string | null
          font_size: number
          id: string
          is_active: boolean
          logo_url: string | null
          message: string
          mode: Database["public"]["Enums"]["broadcast_mode"]
          organization_id: string
          scrolling: boolean
          starts_at: string
          target_ids: string[]
          target_type: Database["public"]["Enums"]["publication_target"]
          text_color: string
          title: string
          updated_at: string
        }
        Insert: {
          background_color?: string
          broadcast_type?: Database["public"]["Enums"]["broadcast_type"]
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          expires_at?: string | null
          font_size?: number
          id?: string
          is_active?: boolean
          logo_url?: string | null
          message: string
          mode?: Database["public"]["Enums"]["broadcast_mode"]
          organization_id: string
          scrolling?: boolean
          starts_at?: string
          target_ids?: string[]
          target_type?: Database["public"]["Enums"]["publication_target"]
          text_color?: string
          title: string
          updated_at?: string
        }
        Update: {
          background_color?: string
          broadcast_type?: Database["public"]["Enums"]["broadcast_type"]
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          expires_at?: string | null
          font_size?: number
          id?: string
          is_active?: boolean
          logo_url?: string | null
          message?: string
          mode?: Database["public"]["Enums"]["broadcast_mode"]
          organization_id?: string
          scrolling?: boolean
          starts_at?: string
          target_ids?: string[]
          target_type?: Database["public"]["Enums"]["publication_target"]
          text_color?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "broadcasts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      device_events: {
        Row: {
          created_at: string
          display_id: string | null
          event_type: string
          id: number
          message: string | null
          metadata: Json
          severity: string
        }
        Insert: {
          created_at?: string
          display_id?: string | null
          event_type: string
          id?: number
          message?: string | null
          metadata?: Json
          severity?: string
        }
        Update: {
          created_at?: string
          display_id?: string | null
          event_type?: string
          id?: number
          message?: string | null
          metadata?: Json
          severity?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_events_display_id_fkey"
            columns: ["display_id"]
            isOneToOne: false
            referencedRelation: "displays"
            referencedColumns: ["id"]
          },
        ]
      }
      device_group_members: {
        Row: {
          display_id: string
          group_id: string
        }
        Insert: {
          display_id: string
          group_id: string
        }
        Update: {
          display_id?: string
          group_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_group_members_display_id_fkey"
            columns: ["display_id"]
            isOneToOne: false
            referencedRelation: "displays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "device_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      device_groups: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string | null
          id: string
          name: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_groups_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      device_heartbeats: {
        Row: {
          created_at: string
          current_media_title: string | null
          display_id: string
          error_message: string | null
          id: number
          network_type: string | null
          payload: Json
          playlist_id: string | null
          software_version: string | null
          status: Database["public"]["Enums"]["display_status"]
          storage_total_mb: number | null
          storage_used_mb: number | null
          temperature_c: number | null
          uptime_seconds: number | null
        }
        Insert: {
          created_at?: string
          current_media_title?: string | null
          display_id: string
          error_message?: string | null
          id?: number
          network_type?: string | null
          payload?: Json
          playlist_id?: string | null
          software_version?: string | null
          status: Database["public"]["Enums"]["display_status"]
          storage_total_mb?: number | null
          storage_used_mb?: number | null
          temperature_c?: number | null
          uptime_seconds?: number | null
        }
        Update: {
          created_at?: string
          current_media_title?: string | null
          display_id?: string
          error_message?: string | null
          id?: number
          network_type?: string | null
          payload?: Json
          playlist_id?: string | null
          software_version?: string | null
          status?: Database["public"]["Enums"]["display_status"]
          storage_total_mb?: number | null
          storage_used_mb?: number | null
          temperature_c?: number | null
          uptime_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "device_heartbeats_display_id_fkey"
            columns: ["display_id"]
            isOneToOne: false
            referencedRelation: "displays"
            referencedColumns: ["id"]
          },
        ]
      }
      displays: {
        Row: {
          activated_at: string | null
          activation_code: string | null
          created_at: string
          current_media_title: string | null
          current_playlist_id: string | null
          deleted_at: string | null
          device_code: string
          device_token_hash: string | null
          health_score: number
          id: string
          ip_address: string | null
          last_error: string | null
          last_heartbeat_at: string | null
          last_online_at: string | null
          last_restart_at: string | null
          location_note: string | null
          mac_address: string | null
          name: string
          network_type: string | null
          organization_id: string
          orientation: string
          registered_at: string | null
          screen_resolution: string | null
          shop_id: string | null
          software_version: string | null
          status: Database["public"]["Enums"]["display_status"]
          storage_total_mb: number | null
          storage_used_mb: number | null
          temperature_c: number | null
          updated_at: string
          uptime_seconds: number | null
        }
        Insert: {
          activated_at?: string | null
          activation_code?: string | null
          created_at?: string
          current_media_title?: string | null
          current_playlist_id?: string | null
          deleted_at?: string | null
          device_code: string
          device_token_hash?: string | null
          health_score?: number
          id?: string
          ip_address?: string | null
          last_error?: string | null
          last_heartbeat_at?: string | null
          last_online_at?: string | null
          last_restart_at?: string | null
          location_note?: string | null
          mac_address?: string | null
          name: string
          network_type?: string | null
          organization_id: string
          orientation?: string
          registered_at?: string | null
          screen_resolution?: string | null
          shop_id?: string | null
          software_version?: string | null
          status?: Database["public"]["Enums"]["display_status"]
          storage_total_mb?: number | null
          storage_used_mb?: number | null
          temperature_c?: number | null
          updated_at?: string
          uptime_seconds?: number | null
        }
        Update: {
          activated_at?: string | null
          activation_code?: string | null
          created_at?: string
          current_media_title?: string | null
          current_playlist_id?: string | null
          deleted_at?: string | null
          device_code?: string
          device_token_hash?: string | null
          health_score?: number
          id?: string
          ip_address?: string | null
          last_error?: string | null
          last_heartbeat_at?: string | null
          last_online_at?: string | null
          last_restart_at?: string | null
          location_note?: string | null
          mac_address?: string | null
          name?: string
          network_type?: string | null
          organization_id?: string
          orientation?: string
          registered_at?: string | null
          screen_resolution?: string | null
          shop_id?: string | null
          software_version?: string | null
          status?: Database["public"]["Enums"]["display_status"]
          storage_total_mb?: number | null
          storage_used_mb?: number | null
          temperature_c?: number | null
          updated_at?: string
          uptime_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "displays_current_playlist_id_fkey"
            columns: ["current_playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "displays_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "displays_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          category: string | null
          checksum: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          description: string | null
          duration_seconds: number | null
          file_size_bytes: number
          folder_id: string | null
          height: number | null
          id: string
          media_type: Database["public"]["Enums"]["media_type"]
          mime_type: string | null
          organization_id: string
          storage_path: string
          tags: string[]
          thumbnail_path: string | null
          title: string
          updated_at: string
          width: number | null
        }
        Insert: {
          category?: string | null
          checksum?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          description?: string | null
          duration_seconds?: number | null
          file_size_bytes?: number
          folder_id?: string | null
          height?: number | null
          id?: string
          media_type: Database["public"]["Enums"]["media_type"]
          mime_type?: string | null
          organization_id: string
          storage_path: string
          tags?: string[]
          thumbnail_path?: string | null
          title: string
          updated_at?: string
          width?: number | null
        }
        Update: {
          category?: string | null
          checksum?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          description?: string | null
          duration_seconds?: number | null
          file_size_bytes?: number
          folder_id?: string | null
          height?: number | null
          id?: string
          media_type?: Database["public"]["Enums"]["media_type"]
          mime_type?: string | null
          organization_id?: string
          storage_path?: string
          tags?: string[]
          thumbnail_path?: string | null
          title?: string
          updated_at?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "media_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_assets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      media_folders: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          name: string
          organization_id: string
          parent_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name: string
          organization_id: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string
          organization_id?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_folders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_folders_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "media_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          deleted_at: string | null
          heartbeat_interval_seconds: number
          id: string
          logo_url: string | null
          name: string
          settings: Json
          slug: string
          timezone: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          heartbeat_interval_seconds?: number
          id?: string
          logo_url?: string | null
          name: string
          settings?: Json
          slug: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          heartbeat_interval_seconds?: number
          id?: string
          logo_url?: string | null
          name?: string
          settings?: Json
          slug?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      playlist_items: {
        Row: {
          created_at: string
          duration_seconds: number | null
          id: string
          media_id: string
          playlist_id: string
          position: number
          transition: Database["public"]["Enums"]["transition_type"] | null
        }
        Insert: {
          created_at?: string
          duration_seconds?: number | null
          id?: string
          media_id: string
          playlist_id: string
          position?: number
          transition?: Database["public"]["Enums"]["transition_type"] | null
        }
        Update: {
          created_at?: string
          duration_seconds?: number | null
          id?: string
          media_id?: string
          playlist_id?: string
          position?: number
          transition?: Database["public"]["Enums"]["transition_type"] | null
        }
        Relationships: [
          {
            foreignKeyName: "playlist_items_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_items_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      playlist_versions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          playlist_id: string
          snapshot: Json
          version: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          playlist_id: string
          snapshot: Json
          version: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          playlist_id?: string
          snapshot?: Json
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "playlist_versions_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      playlists: {
        Row: {
          created_at: string
          created_by: string | null
          default_duration_seconds: number
          default_transition: Database["public"]["Enums"]["transition_type"]
          deleted_at: string | null
          description: string | null
          id: string
          is_archived: boolean
          loop_enabled: boolean
          name: string
          organization_id: string
          priority: number
          shuffle: boolean
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          default_duration_seconds?: number
          default_transition?: Database["public"]["Enums"]["transition_type"]
          deleted_at?: string | null
          description?: string | null
          id?: string
          is_archived?: boolean
          loop_enabled?: boolean
          name: string
          organization_id: string
          priority?: number
          shuffle?: boolean
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          default_duration_seconds?: number
          default_transition?: Database["public"]["Enums"]["transition_type"]
          deleted_at?: string | null
          description?: string | null
          id?: string
          is_archived?: boolean
          loop_enabled?: boolean
          name?: string
          organization_id?: string
          priority?: number
          shuffle?: boolean
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "playlists_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          deleted_at: string | null
          email: string | null
          full_name: string | null
          id: string
          last_seen_at: string | null
          organization_id: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          last_seen_at?: string | null
          organization_id?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          last_seen_at?: string | null
          organization_id?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      publications: {
        Row: {
          device_count: number
          id: string
          notes: string | null
          organization_id: string
          playlist_id: string
          playlist_version: number
          published_at: string
          published_by: string | null
          target_ids: string[]
          target_type: Database["public"]["Enums"]["publication_target"]
        }
        Insert: {
          device_count?: number
          id?: string
          notes?: string | null
          organization_id: string
          playlist_id: string
          playlist_version?: number
          published_at?: string
          published_by?: string | null
          target_ids?: string[]
          target_type: Database["public"]["Enums"]["publication_target"]
        }
        Update: {
          device_count?: number
          id?: string
          notes?: string | null
          organization_id?: string
          playlist_id?: string
          playlist_version?: number
          published_at?: string
          published_by?: string | null
          target_ids?: string[]
          target_type?: Database["public"]["Enums"]["publication_target"]
        }
        Relationships: [
          {
            foreignKeyName: "publications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publications_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      schedules: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          end_date: string | null
          end_time: string
          holiday_mode: boolean
          id: string
          is_active: boolean
          name: string
          organization_id: string
          playlist_id: string
          priority: number
          start_date: string
          start_time: string
          target_ids: string[]
          target_type: Database["public"]["Enums"]["publication_target"]
          updated_at: string
          weekdays: number[]
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          end_date?: string | null
          end_time?: string
          holiday_mode?: boolean
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          playlist_id: string
          priority?: number
          start_date: string
          start_time?: string
          target_ids?: string[]
          target_type?: Database["public"]["Enums"]["publication_target"]
          updated_at?: string
          weekdays?: number[]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          end_date?: string | null
          end_time?: string
          holiday_mode?: boolean
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          playlist_id?: string
          priority?: number
          start_date?: string
          start_time?: string
          target_ids?: string[]
          target_type?: Database["public"]["Enums"]["publication_target"]
          updated_at?: string
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "schedules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedules_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      shops: {
        Row: {
          address: string | null
          city: string | null
          code: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          deleted_at: string | null
          id: string
          manager_name: string | null
          name: string
          notes: string | null
          organization_id: string
          region: string | null
          status: Database["public"]["Enums"]["shop_status"]
          timezone: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          city?: string | null
          code: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          manager_name?: string | null
          name: string
          notes?: string | null
          organization_id: string
          region?: string | null
          status?: Database["public"]["Enums"]["shop_status"]
          timezone?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          code?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          manager_name?: string | null
          name?: string
          notes?: string | null
          organization_id?: string
          region?: string | null
          status?: Database["public"]["Enums"]["shop_status"]
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shops_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      [_ in never]: never
    }
    Functions: {
      can_write: { Args: never; Returns: boolean }
      current_org_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "manager" | "viewer"
      broadcast_mode: "fullscreen" | "ticker" | "centered"
      broadcast_type:
        | "information"
        | "emergency"
        | "warning"
        | "success"
        | "promotion"
      display_status:
        | "online"
        | "offline"
        | "idle"
        | "playing"
        | "downloading"
        | "error"
        | "updating"
        | "needs_attention"
      media_type: "image" | "video" | "animation"
      publication_target: "organization" | "shop" | "group" | "display"
      shop_status: "active" | "inactive" | "maintenance"
      transition_type: "none" | "fade" | "slide" | "zoom" | "crossfade"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "manager", "viewer"],
      broadcast_mode: ["fullscreen", "ticker", "centered"],
      broadcast_type: [
        "information",
        "emergency",
        "warning",
        "success",
        "promotion",
      ],
      display_status: [
        "online",
        "offline",
        "idle",
        "playing",
        "downloading",
        "error",
        "updating",
        "needs_attention",
      ],
      media_type: ["image", "video", "animation"],
      publication_target: ["organization", "shop", "group", "display"],
      shop_status: ["active", "inactive", "maintenance"],
      transition_type: ["none", "fade", "slide", "zoom", "crossfade"],
    },
  },
} as const
