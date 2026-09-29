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
      follows: {
        Row: {
          created_at: string
          followee_id: string
          follower_id: string
          responded_at: string | null
          status: string
        }
        Insert: {
          created_at?: string
          followee_id: string
          follower_id: string
          responded_at?: string | null
          status: string
        }
        Update: {
          created_at?: string
          followee_id?: string
          follower_id?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_followee_id_fkey"
            columns: ["followee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          athlete_score: number | null
          athlete_score_updated_at: string | null
          avatar_path: string | null
          bio: string | null
          created_at: string
          display_name: string
          experience_band: string | null
          handle: string
          id: string
          is_public: boolean
          location_name: string | null
          onboarding_completed_at: string | null
          onboarding_step: string | null
          running_tags: string[]
          typical_distance: string | null
          typical_pace_seconds: number | null
          updated_at: string
        }
        Insert: {
          athlete_score?: number | null
          athlete_score_updated_at?: string | null
          avatar_path?: string | null
          bio?: string | null
          created_at?: string
          display_name: string
          experience_band?: string | null
          handle: string
          id: string
          is_public?: boolean
          location_name?: string | null
          onboarding_completed_at?: string | null
          onboarding_step?: string | null
          running_tags?: string[]
          typical_distance?: string | null
          typical_pace_seconds?: number | null
          updated_at?: string
        }
        Update: {
          athlete_score?: number | null
          athlete_score_updated_at?: string | null
          avatar_path?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          experience_band?: string | null
          handle?: string
          id?: string
          is_public?: boolean
          location_name?: string | null
          onboarding_completed_at?: string | null
          onboarding_step?: string | null
          running_tags?: string[]
          typical_distance?: string | null
          typical_pace_seconds?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      running_prs: {
        Row: {
          created_at: string
          distance_key: string
          id: string
          recorded_at: string | null
          source: string
          strava_activity_id: number | null
          time_seconds: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          distance_key: string
          id?: string
          recorded_at?: string | null
          source: string
          strava_activity_id?: number | null
          time_seconds: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          distance_key?: string
          id?: string
          recorded_at?: string | null
          source?: string
          strava_activity_id?: number | null
          time_seconds?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "running_prs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      social_run_participants: {
        Row: {
          responded_at: string
          rsvp_status: Database["public"]["Enums"]["rsvp_status"]
          social_run_id: string
          user_id: string
        }
        Insert: {
          responded_at?: string
          rsvp_status: Database["public"]["Enums"]["rsvp_status"]
          social_run_id: string
          user_id: string
        }
        Update: {
          responded_at?: string
          rsvp_status?: Database["public"]["Enums"]["rsvp_status"]
          social_run_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_run_participants_social_run_id_fkey"
            columns: ["social_run_id"]
            isOneToOne: false
            referencedRelation: "social_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_run_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      social_runs: {
        Row: {
          country: string | null
          created_at: string
          description: string | null
          distance_m: number
          district: string | null
          going_count: number
          host_id: string
          id: string
          latitude: number | null
          location_name: string
          location_type:
            | Database["public"]["Enums"]["social_run_location_type"]
            | null
          longitude: number | null
          meeting_point: string
          municipality: string | null
          organizer_name: string
          pace_max_seconds_per_km: number
          pace_min_seconds_per_km: number
          starts_at: string
          status: Database["public"]["Enums"]["social_run_status"]
          title: string
          updated_at: string
        }
        Insert: {
          country?: string | null
          created_at?: string
          description?: string | null
          distance_m: number
          district?: string | null
          going_count?: number
          host_id: string
          id?: string
          latitude?: number | null
          location_name: string
          location_type?:
            | Database["public"]["Enums"]["social_run_location_type"]
            | null
          longitude?: number | null
          meeting_point: string
          municipality?: string | null
          organizer_name?: string
          pace_max_seconds_per_km: number
          pace_min_seconds_per_km: number
          starts_at: string
          status?: Database["public"]["Enums"]["social_run_status"]
          title: string
          updated_at?: string
        }
        Update: {
          country?: string | null
          created_at?: string
          description?: string | null
          distance_m?: number
          district?: string | null
          going_count?: number
          host_id?: string
          id?: string
          latitude?: number | null
          location_name?: string
          location_type?:
            | Database["public"]["Enums"]["social_run_location_type"]
            | null
          longitude?: number | null
          meeting_point?: string
          municipality?: string | null
          organizer_name?: string
          pace_max_seconds_per_km?: number
          pace_min_seconds_per_km?: number
          starts_at?: string
          status?: Database["public"]["Enums"]["social_run_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_runs_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      strava_activities: {
        Row: {
          created_at: string
          distance_m: number | null
          id: number
          moving_time_s: number | null
          name: string | null
          private: boolean
          raw_summary: Json | null
          sport_type: string | null
          start_date: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          distance_m?: number | null
          id: number
          moving_time_s?: number | null
          name?: string | null
          private?: boolean
          raw_summary?: Json | null
          sport_type?: string | null
          start_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          distance_m?: number | null
          id?: number
          moving_time_s?: number | null
          name?: string | null
          private?: boolean
          raw_summary?: Json | null
          sport_type?: string | null
          start_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "strava_activities_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      strava_connections: {
        Row: {
          access_token: string
          athlete_id: number
          created_at: string
          expires_at: string
          refresh_token: string
          scopes: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token: string
          athlete_id: number
          created_at?: string
          expires_at: string
          refresh_token: string
          scopes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          athlete_id?: number
          created_at?: string
          expires_at?: string
          refresh_token?: string
          scopes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "strava_connections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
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
      can_join_social_run: {
        Args: { run: Database["public"]["Tables"]["social_runs"]["Row"] }
        Returns: boolean
      }
      going_faces_for_run: {
        Args: { run_id: string }
        Returns: {
          avatar_path: string
          display_name: string
          handle: string
          is_host: boolean
          user_id: string
        }[]
      }
      going_faces_for_runs: {
        Args: { face_limit?: number; run_ids: string[] }
        Returns: {
          avatar_path: string
          display_name: string
          handle: string
          social_run_id: string
          user_id: string
        }[]
      }
      is_following: { Args: { target: string }; Returns: boolean }
      is_run_host: { Args: { run_id: string }; Returns: boolean }
      is_run_participant: { Args: { run_id: string }; Returns: boolean }
      strava_status: {
        Args: never
        Returns: {
          athlete_id: number
          connected: boolean
          scopes: string
          updated_at: string
        }[]
      }
    }
    Enums: {
      rsvp_status: "going" | "not_going"
      social_run_location_type: "gps" | "selected"
      social_run_status: "scheduled" | "cancelled" | "completed"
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
      rsvp_status: ["going", "not_going"],
      social_run_location_type: ["gps", "selected"],
      social_run_status: ["scheduled", "cancelled", "completed"],
    },
  },
} as const
