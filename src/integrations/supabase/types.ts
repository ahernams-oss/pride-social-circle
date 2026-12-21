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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      access_level_audit: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          new_level: string
          old_level: string
          reason: string | null
          target_user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_level: string
          old_level: string
          reason?: string | null
          target_user_id: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_level?: string
          old_level?: string
          reason?: string | null
          target_user_id?: string
        }
        Relationships: []
      }
      access_level_permissions: {
        Row: {
          can_approve: boolean
          can_create: boolean
          can_delete: boolean
          can_edit: boolean
          can_view: boolean
          created_at: string
          id: string
          level_key: string
          menu_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          can_approve?: boolean
          can_create?: boolean
          can_delete?: boolean
          can_edit?: boolean
          can_view?: boolean
          created_at?: string
          id?: string
          level_key: string
          menu_key: string
          updated_at?: string
        }
        Update: {
          can_approve?: boolean
          can_create?: boolean
          can_delete?: boolean
          can_edit?: boolean
          can_view?: boolean
          created_at?: string
          id?: string
          level_key?: string
          menu_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_level_permissions_level_key_fkey"
            columns: ["level_key"]
            isOneToOne: false
            referencedRelation: "access_levels"
            referencedColumns: ["key"]
          },
        ]
      }
      access_levels: {
        Row: {
          base_level: string
          created_at: string
          description: string
          is_builtin: boolean
          key: string
          label: string
          rank: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_level?: string
          created_at?: string
          description?: string
          is_builtin?: boolean
          key: string
          label: string
          rank?: number
          updated_at?: string
        }
        Update: {
          base_level?: string
          created_at?: string
          description?: string
          is_builtin?: boolean
          key?: string
          label?: string
          rank?: number
          updated_at?: string
        }
        Relationships: []
      }
      ballot_choices: {
        Row: {
          ballot_id: string
          candidate_id: string | null
          created_at: string
          id: string
          position_id: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          ballot_id: string
          candidate_id?: string | null
          created_at?: string
          id?: string
          position_id?: string | null
          value?: string | null
        }
        Update: {
          ballot_id?: string
          candidate_id?: string | null
          created_at?: string
          id?: string
          position_id?: string | null
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ballot_choices_ballot_id_fkey"
            columns: ["ballot_id"]
            isOneToOne: false
            referencedRelation: "election_ballots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ballot_choices_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "election_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ballot_choices_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "election_positions"
            referencedColumns: ["id"]
          },
        ]
      }
      club_roles: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      clubs: {
        Row: {
          city: string
          created_at: string
          created_by: string | null
          description: string
          district: string
          founded_year: number | null
          id: string
          is_suspended: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          created_by?: string | null
          description?: string
          district?: string
          founded_year?: number | null
          id?: string
          is_suspended?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          city?: string
          created_at?: string
          created_by?: string | null
          description?: string
          district?: string
          founded_year?: number | null
          id?: string
          is_suspended?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      connecta_legal_acceptances: {
        Row: {
          accepted_at: string
          manual_version: string
          privacy_url: string
          privacy_version: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          manual_version: string
          privacy_url: string
          privacy_version: string
          user_id: string
        }
        Update: {
          accepted_at?: string
          manual_version?: string
          privacy_url?: string
          privacy_version?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "connecta_legal_acceptances_manual_version_fkey"
            columns: ["manual_version"]
            isOneToOne: false
            referencedRelation: "connecta_legal_documents"
            referencedColumns: ["version"]
          },
          {
            foreignKeyName: "connecta_legal_acceptances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      connecta_legal_documents: {
        Row: {
          effective_date: string
          enabled: boolean
          manual_text: string
          privacy_url: string | null
          privacy_version: string | null
          version: string
        }
        ComputedFields: never
        Insert: {
          effective_date: string
          enabled?: boolean
          manual_text: string
          privacy_url?: string | null
          privacy_version?: string | null
          version: string
        }
        Update: {
          effective_date?: string
          enabled?: boolean
          manual_text?: string
          privacy_url?: string | null
          privacy_version?: string | null
          version?: string
        }
        Relationships: []
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
        }
        Relationships: []
      }
      district_roles: {
        Row: {
          assigned_user_id: string | null
          created_at: string
          created_by: string | null
          description: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_user_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          assigned_user_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "district_roles_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      district_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          category: string
          created_at: string
          description: string | null
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          mime_type: string | null
          title: string
          updated_at: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          title: string
          updated_at?: string
          uploaded_by: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          title?: string
          updated_at?: string
          uploaded_by?: string
        }
        Relationships: []
      }
      election_ballots: {
        Row: {
          election_id: string
          id: string
          kiosk_session_id: string | null
          submitted_at: string
          voter_id: string
        }
        ComputedFields: never
        Insert: {
          election_id: string
          id?: string
          kiosk_session_id?: string | null
          submitted_at?: string
          voter_id: string
        }
        Update: {
          election_id?: string
          id?: string
          kiosk_session_id?: string | null
          submitted_at?: string
          voter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "election_ballots_election_id_fkey"
            columns: ["election_id"]
            isOneToOne: false
            referencedRelation: "elections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "election_ballots_kiosk_session_id_fkey"
            columns: ["kiosk_session_id"]
            isOneToOne: false
            referencedRelation: "kiosk_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      election_candidates: {
        Row: {
          created_at: string
          description: string | null
          election_id: string
          id: string
          name: string
          order_index: number
          photo_url: string | null
          position_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          election_id: string
          id?: string
          name: string
          order_index?: number
          photo_url?: string | null
          position_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          election_id?: string
          id?: string
          name?: string
          order_index?: number
          photo_url?: string | null
          position_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "election_candidates_election_id_fkey"
            columns: ["election_id"]
            isOneToOne: false
            referencedRelation: "elections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "election_candidates_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "election_positions"
            referencedColumns: ["id"]
          },
        ]
      }
      election_positions: {
        Row: {
          created_at: string
          election_id: string
          id: string
          name: string
          order_index: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          election_id: string
          id?: string
          name: string
          order_index?: number
        }
        Update: {
          created_at?: string
          election_id?: string
          id?: string
          name?: string
          order_index?: number
        }
        Relationships: [
          {
            foreignKeyName: "election_positions_election_id_fkey"
            columns: ["election_id"]
            isOneToOne: false
            referencedRelation: "elections"
            referencedColumns: ["id"]
          },
        ]
      }
      elections: {
        Row: {
          allow_kiosk: boolean
          created_at: string
          created_by: string
          description: string | null
          ends_at: string | null
          id: string
          max_choices: number
          starts_at: string | null
          status: Database["public"]["Enums"]["election_status"]
          title: string
          type: Database["public"]["Enums"]["election_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_kiosk?: boolean
          created_at?: string
          created_by: string
          description?: string | null
          ends_at?: string | null
          id?: string
          max_choices?: number
          starts_at?: string | null
          status?: Database["public"]["Enums"]["election_status"]
          title: string
          type: Database["public"]["Enums"]["election_type"]
          updated_at?: string
        }
        Update: {
          allow_kiosk?: boolean
          created_at?: string
          created_by?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          max_choices?: number
          starts_at?: string | null
          status?: Database["public"]["Enums"]["election_status"]
          title?: string
          type?: Database["public"]["Enums"]["election_type"]
          updated_at?: string
        }
        Relationships: []
      }
      event_attendances: {
        Row: {
          canceled_at: string | null
          created_at: string
          event_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          canceled_at?: string | null
          created_at?: string
          event_id: string
          id?: string
          user_id: string
        }
        Update: {
          canceled_at?: string | null
          created_at?: string
          event_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_attendances_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_companions: {
        Row: {
          age: number
          attendance_id: string
          created_at: string
          id: string
          is_lion: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          age: number
          attendance_id: string
          created_at?: string
          id?: string
          is_lion?: boolean
          name: string
        }
        Update: {
          age?: number
          attendance_id?: string
          created_at?: string
          id?: string
          is_lion?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_companions_attendance_id_fkey"
            columns: ["attendance_id"]
            isOneToOne: false
            referencedRelation: "event_attendances"
            referencedColumns: ["id"]
          },
        ]
      }
      event_form_responses: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          form_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          created_at?: string
          form_id: string
          id?: string
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          form_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_form_responses_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "event_forms"
            referencedColumns: ["id"]
          },
        ]
      }
      event_forms: {
        Row: {
          created_at: string
          created_by: string
          description: string
          event_id: string
          id: string
          questions: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          event_id: string
          id?: string
          questions?: NonNullable<Json>
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          event_id?: string
          id?: string
          questions?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_forms_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string
          created_by: string
          description: string
          ends_at: string | null
          id: string
          location: string
          registration_deadline: string | null
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          ends_at?: string | null
          id?: string
          location?: string
          registration_deadline?: string | null
          starts_at: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          ends_at?: string | null
          id?: string
          location?: string
          registration_deadline?: string | null
          starts_at?: string
          title?: string
        }
        Relationships: []
      }
      idll_editions: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          place_date: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          place_date?: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          place_date?: string
          title?: string
        }
        Relationships: []
      }
      idll_participants: {
        Row: {
          created_at: string
          display_name: string
          edition_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          edition_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          edition_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "idll_participants_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "idll_editions"
            referencedColumns: ["id"]
          },
        ]
      }
      idll_signers: {
        Row: {
          created_at: string
          display_name: string
          edition_id: string
          id: string
          order_index: number
          role_label: string
          signature_data: string | null
          signed_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          edition_id: string
          id?: string
          order_index?: number
          role_label?: string
          signature_data?: string | null
          signed_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          edition_id?: string
          id?: string
          order_index?: number
          role_label?: string
          signature_data?: string | null
          signed_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "idll_signers_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "idll_editions"
            referencedColumns: ["id"]
          },
        ]
      }
      kiosk_sessions: {
        Row: {
          active: boolean
          closed_at: string | null
          election_id: string
          id: string
          opened_at: string
          opened_by: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          closed_at?: string | null
          election_id: string
          id?: string
          opened_at?: string
          opened_by: string
        }
        Update: {
          active?: boolean
          closed_at?: string | null
          election_id?: string
          id?: string
          opened_at?: string
          opened_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "kiosk_sessions_election_id_fkey"
            columns: ["election_id"]
            isOneToOne: false
            referencedRelation: "elections"
            referencedColumns: ["id"]
          },
        ]
      }
      member_lions_awards: {
        Row: {
          awarded_on: string
          category: string
          created_at: string
          description: string
          document_url: string | null
          granted_by: string
          id: string
          institution: string
          title: string
          updated_at: string | null
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          awarded_on: string
          category: string
          created_at?: string
          description?: string
          document_url?: string | null
          granted_by?: string
          id?: string
          institution?: string
          title: string
          updated_at?: string | null
          updated_by?: string | null
          user_id: string
        }
        Update: {
          awarded_on?: string
          category?: string
          created_at?: string
          description?: string
          document_url?: string | null
          granted_by?: string
          id?: string
          institution?: string
          title?: string
          updated_at?: string | null
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_lions_awards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_registry: {
        Row: {
          birth_date: string | null
          cpf: string | null
          created_at: string
          created_by: string | null
          full_name: string
          id: string
          lion_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          full_name: string
          id?: string
          lion_number?: string | null
          updated_at?: string
        }
        Update: {
          birth_date?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          full_name?: string
          id?: string
          lion_number?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      memorial_tributes: {
        Row: {
          avatar_url: string | null
          birth_date: string | null
          city: string
          club_name: string
          created_at: string
          created_by: string
          death_date: string
          full_name: string
          id: string
          lions_title: string | null
          member_id: string | null
          photo_path: string | null
          tribute: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          birth_date?: string | null
          city?: string
          club_name: string
          created_at?: string
          created_by: string
          death_date: string
          full_name: string
          id?: string
          lions_title?: string | null
          member_id?: string | null
          photo_path?: string | null
          tribute: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          avatar_url?: string | null
          birth_date?: string | null
          city?: string
          club_name?: string
          created_at?: string
          created_by?: string
          death_date?: string
          full_name?: string
          id?: string
          lions_title?: string | null
          member_id?: string | null
          photo_path?: string | null
          tribute?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "memorial_tributes_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_completions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          mission_id: string
          review_note: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          mission_id: string
          review_note?: string | null
          status?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          mission_id?: string
          review_note?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_completions_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
        ]
      }
      missions: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          id: string
          points: number
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          points?: number
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          points?: number
          title?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          actor_id: string | null
          conversation_id: string | null
          created_at: string
          id: string
          post_id: string | null
          read: boolean
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          conversation_id?: string | null
          created_at?: string
          id?: string
          post_id?: string | null
          read?: boolean
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          actor_id?: string | null
          conversation_id?: string | null
          created_at?: string
          id?: string
          post_id?: string | null
          read?: boolean
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      password_resets: {
        Row: {
          attempts: number
          created_at: string
          email: string
          reset_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          email: string
          reset_by?: string | null
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          email?: string
          reset_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      poll_options: {
        Row: {
          id: string
          image_url: string | null
          order_index: number
          question_id: string
          text: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          image_url?: string | null
          order_index?: number
          question_id: string
          text: string
        }
        Update: {
          id?: string
          image_url?: string | null
          order_index?: number
          question_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_options_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "poll_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_questions: {
        Row: {
          allow_multiple: boolean
          id: string
          image_url: string | null
          order_index: number
          poll_id: string
          text: string
        }
        ComputedFields: never
        Insert: {
          allow_multiple?: boolean
          id?: string
          image_url?: string | null
          order_index?: number
          poll_id: string
          text: string
        }
        Update: {
          allow_multiple?: boolean
          id?: string
          image_url?: string | null
          order_index?: number
          poll_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_questions_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_votes: {
        Row: {
          created_at: string
          id: string
          option_id: string
          question_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          option_id: string
          question_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          option_id?: string
          question_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poll_votes_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "poll_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      polls: {
        Row: {
          created_at: string
          created_by: string
          description: string
          ends_at: string
          id: string
          image_url: string | null
          published_at: string | null
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          description?: string
          ends_at: string
          id?: string
          image_url?: string | null
          published_at?: string | null
          starts_at: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          ends_at?: string
          id?: string
          image_url?: string | null
          published_at?: string | null
          starts_at?: string
          title?: string
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          author_id: string
          content: string
          created_at: string
          hidden_at: string | null
          hidden_by: string | null
          id: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          content: string
          created_at?: string
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          post_id: string
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: string
          reaction: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          reaction?: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          reaction?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          content: string
          created_at: string
          hidden_at: string | null
          hidden_by: string | null
          id: string
          image_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          content: string
          created_at?: string
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          image_url?: string | null
          updated_at?: string
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          image_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      profile_educations: {
        Row: {
          course: string
          created_at: string
          id: string
          institution: string
          level: string
          updated_at: string
          user_id: string
          year_end: number | null
          year_start: number | null
        }
        ComputedFields: never
        Insert: {
          course?: string
          created_at?: string
          id?: string
          institution?: string
          level?: string
          updated_at?: string
          user_id: string
          year_end?: number | null
          year_start?: number | null
        }
        Update: {
          course?: string
          created_at?: string
          id?: string
          institution?: string
          level?: string
          updated_at?: string
          user_id?: string
          year_end?: number | null
          year_start?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          access_level: string | null
          avatar_url: string | null
          bairro: string
          bio: string
          birth_date: string | null
          cep: string
          city: string
          club_name: string
          complemento: string
          cover_url: string | null
          cpf: string
          created_at: string
          email: string | null
          estado: string
          full_name: string
          id: string
          is_active: boolean
          lion_number: string
          lions_title: string | null
          logradouro: string
          numero: string
          onboarding_done: boolean
          phone: string | null
          role_in_club: string
          role_in_district: string
          status: Database["public"]["Enums"]["profile_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_level?: string | null
          avatar_url?: string | null
          bairro?: string
          bio?: string
          birth_date?: string | null
          cep?: string
          city?: string
          club_name?: string
          complemento?: string
          cover_url?: string | null
          cpf?: string
          created_at?: string
          email?: string | null
          estado?: string
          full_name?: string
          id: string
          is_active?: boolean
          lion_number?: string
          lions_title?: string | null
          logradouro?: string
          numero?: string
          onboarding_done?: boolean
          phone?: string | null
          role_in_club?: string
          role_in_district?: string
          status?: Database["public"]["Enums"]["profile_status"]
          updated_at?: string
        }
        Update: {
          access_level?: string | null
          avatar_url?: string | null
          bairro?: string
          bio?: string
          birth_date?: string | null
          cep?: string
          city?: string
          club_name?: string
          complemento?: string
          cover_url?: string | null
          cpf?: string
          created_at?: string
          email?: string | null
          estado?: string
          full_name?: string
          id?: string
          is_active?: boolean
          lion_number?: string
          lions_title?: string | null
          logradouro?: string
          numero?: string
          onboarding_done?: boolean
          phone?: string | null
          role_in_club?: string
          role_in_district?: string
          status?: Database["public"]["Enums"]["profile_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_access_level_fkey"
            columns: ["access_level"]
            isOneToOne: false
            referencedRelation: "access_levels"
            referencedColumns: ["key"]
          },
        ]
      }
      super_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_activation_audit: {
        Row: {
          active: boolean
          changed_by: string | null
          created_at: string
          id: string
          reason: string | null
          target_user_id: string
        }
        ComputedFields: never
        Insert: {
          active: boolean
          changed_by?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          target_user_id: string
        }
        Update: {
          active?: boolean
          changed_by?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          target_user_id?: string
        }
        Relationships: []
      }
      user_activity_daily: {
        Row: {
          day: string
          last_seen_at: string
          seconds: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day?: string
          last_seen_at?: string
          seconds?: number
          user_id: string
        }
        Update: {
          day?: string
          last_seen_at?: string
          seconds?: number
          user_id?: string
        }
        Relationships: []
      }
      user_role_history: {
        Row: {
          created_at: string
          end_date: string | null
          end_year: number | null
          id: string
          role_name: string
          scope: string
          start_date: string
          start_year: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date?: string | null
          end_year?: number | null
          id?: string
          role_name: string
          scope: string
          start_date: string
          start_year?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_date?: string | null
          end_year?: number | null
          id?: string
          role_name?: string
          scope?: string
          start_date?: string
          start_year?: number | null
          updated_at?: string
          user_id?: string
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
      vf_auditoria: {
        Row: {
          acao: string
          created_at: string
          detalhes: Json | null
          dispositivo: string | null
          entidade: string | null
          entidade_id: string | null
          id: string
          modulo: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          detalhes?: Json | null
          dispositivo?: string | null
          entidade?: string | null
          entidade_id?: string | null
          id?: string
          modulo: string
          user_id?: string | null
        }
        Update: {
          acao?: string
          created_at?: string
          detalhes?: Json | null
          dispositivo?: string | null
          entidade?: string | null
          entidade_id?: string | null
          id?: string
          modulo?: string
          user_id?: string | null
        }
        Relationships: []
      }
      vf_candidaturas: {
        Row: {
          associado_id: string | null
          cargo: string
          created_at: string
          eleicao_id: string
          foto_url: string | null
          id: string
          nome: string
          numero: string | null
          proposta: string | null
          status: Database["public"]["Enums"]["vf_status_candidatura"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          associado_id?: string | null
          cargo: string
          created_at?: string
          eleicao_id: string
          foto_url?: string | null
          id?: string
          nome: string
          numero?: string | null
          proposta?: string | null
          status?: Database["public"]["Enums"]["vf_status_candidatura"]
          updated_at?: string
        }
        Update: {
          associado_id?: string | null
          cargo?: string
          created_at?: string
          eleicao_id?: string
          foto_url?: string | null
          id?: string
          nome?: string
          numero?: string | null
          proposta?: string | null
          status?: Database["public"]["Enums"]["vf_status_candidatura"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vf_candidaturas_associado_id_fkey"
            columns: ["associado_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vf_candidaturas_eleicao_id_fkey"
            columns: ["eleicao_id"]
            isOneToOne: false
            referencedRelation: "vf_eleicoes"
            referencedColumns: ["id"]
          },
        ]
      }
      vf_comissao: {
        Row: {
          associado_id: string | null
          created_at: string
          eleicao_id: string
          funcao: Database["public"]["Enums"]["vf_funcao_comissao"]
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          associado_id?: string | null
          created_at?: string
          eleicao_id: string
          funcao: Database["public"]["Enums"]["vf_funcao_comissao"]
          id?: string
          nome: string
        }
        Update: {
          associado_id?: string | null
          created_at?: string
          eleicao_id?: string
          funcao?: Database["public"]["Enums"]["vf_funcao_comissao"]
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "vf_comissao_associado_id_fkey"
            columns: ["associado_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vf_comissao_eleicao_id_fkey"
            columns: ["eleicao_id"]
            isOneToOne: false
            referencedRelation: "vf_eleicoes"
            referencedColumns: ["id"]
          },
        ]
      }
      vf_delegados: {
        Row: {
          associado_id: string | null
          clube: string | null
          codigo_acesso: string
          created_at: string
          credenciado: boolean
          eleicao_id: string
          habilitado_votar: boolean
          id: string
          ja_votou: boolean
          nome: string
          presente: boolean
          suplente_acionado: boolean
          tipo: Database["public"]["Enums"]["vf_tipo_delegado"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          associado_id?: string | null
          clube?: string | null
          codigo_acesso: string
          created_at?: string
          credenciado?: boolean
          eleicao_id: string
          habilitado_votar?: boolean
          id?: string
          ja_votou?: boolean
          nome: string
          presente?: boolean
          suplente_acionado?: boolean
          tipo?: Database["public"]["Enums"]["vf_tipo_delegado"]
          updated_at?: string
        }
        Update: {
          associado_id?: string | null
          clube?: string | null
          codigo_acesso?: string
          created_at?: string
          credenciado?: boolean
          eleicao_id?: string
          habilitado_votar?: boolean
          id?: string
          ja_votou?: boolean
          nome?: string
          presente?: boolean
          suplente_acionado?: boolean
          tipo?: Database["public"]["Enums"]["vf_tipo_delegado"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vf_delegados_associado_id_fkey"
            columns: ["associado_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vf_delegados_eleicao_id_fkey"
            columns: ["eleicao_id"]
            isOneToOne: false
            referencedRelation: "vf_eleicoes"
            referencedColumns: ["id"]
          },
        ]
      }
      vf_eleicoes: {
        Row: {
          created_at: string
          created_by: string | null
          data_eleicao: string
          descricao: string | null
          distrito: string | null
          id: string
          pin_url: string | null
          status: Database["public"]["Enums"]["vf_status_eleicao"]
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data_eleicao: string
          descricao?: string | null
          distrito?: string | null
          id?: string
          pin_url?: string | null
          status?: Database["public"]["Enums"]["vf_status_eleicao"]
          titulo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data_eleicao?: string
          descricao?: string | null
          distrito?: string | null
          id?: string
          pin_url?: string | null
          status?: Database["public"]["Enums"]["vf_status_eleicao"]
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      vf_votos: {
        Row: {
          candidatura_id: string | null
          cargo: string
          created_at: string
          delegado_id: string
          dispositivo: string | null
          eleicao_id: string
          id: string
          tipo: Database["public"]["Enums"]["vf_tipo_voto"]
        }
        ComputedFields: never
        Insert: {
          candidatura_id?: string | null
          cargo: string
          created_at?: string
          delegado_id: string
          dispositivo?: string | null
          eleicao_id: string
          id?: string
          tipo: Database["public"]["Enums"]["vf_tipo_voto"]
        }
        Update: {
          candidatura_id?: string | null
          cargo?: string
          created_at?: string
          delegado_id?: string
          dispositivo?: string | null
          eleicao_id?: string
          id?: string
          tipo?: Database["public"]["Enums"]["vf_tipo_voto"]
        }
        Relationships: [
          {
            foreignKeyName: "vf_votos_candidatura_id_fkey"
            columns: ["candidatura_id"]
            isOneToOne: false
            referencedRelation: "vf_candidaturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vf_votos_delegado_id_fkey"
            columns: ["delegado_id"]
            isOneToOne: false
            referencedRelation: "vf_delegados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vf_votos_eleicao_id_fkey"
            columns: ["eleicao_id"]
            isOneToOne: false
            referencedRelation: "vf_eleicoes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_connecta_manual: {
        Args: { _agreed: boolean; _version: string }
        Returns: string
      }
      account_is_active: { Args: { _user_id: string }; Returns: boolean }
      admin_online_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          city: string
          club_name: string
          full_name: string
          last_seen_at: string
          user_id: string
        }[]
      }
      admin_set_access_level: {
        Args: { _level: string; _reason?: string; _user_id: string }
        Returns: string
      }
      admin_set_user_active: {
        Args: { _active: boolean; _reason?: string; _user_id: string }
        Returns: boolean
      }
      can_manage_event: {
        Args: { _event_id: string; _user: string }
        Returns: boolean
      }
      can_manage_event_form: {
        Args: { _form_id: string; _user: string }
        Returns: boolean
      }
      can_menu: {
        Args: { _action: string; _menu: string; _user_id: string }
        Returns: boolean
      }
      current_access_level: { Args: { _user_id: string }; Returns: string }
      election_results: {
        Args: { _election_id: string }
        Returns: {
          candidate_id: string
          candidate_name: string
          position_id: string
          position_name: string
          value: string
          votes: number
        }[]
      }
      get_or_create_direct_conversation: {
        Args: { _target_user_id: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      idll_is_member: {
        Args: { _edition: string; _user: string }
        Returns: boolean
      }
      is_approved: { Args: { _user_id: string }; Returns: boolean }
      is_conversation_participant: {
        Args: { _conv: string; _user: string }
        Returns: boolean
      }
      is_moderator: { Args: { _user_id: string }; Returns: boolean }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      management_stats: {
        Args: { _since?: string }
        Returns: {
          avatar_url: string
          club_name: string
          comments: number
          events_joined: number
          full_name: string
          last_seen_at: string
          likes_given: number
          likes_received: number
          messages: number
          missions_done: number
          poll_votes: number
          posts: number
          seconds_online: number
          user_id: string
        }[]
      }
      poll_is_draft: { Args: { _poll_id: string }; Returns: boolean }
      poll_results: {
        Args: { _poll_id: string }
        Returns: {
          option_id: string
          voters: number
          votes: number
        }[]
      }
      post_reaction_summary: {
        Args: { _post_ids: string[] }
        Returns: {
          mine: boolean
          post_id: string
          reaction: string
          total: number
        }[]
      }
      profile_full_details: { Args: { _user_id: string }; Returns: Json }
      registry_verification: {
        Args: { _user_id: string }
        Returns: {
          birth_ok: boolean
          cpf_ok: boolean
          lion_ok: boolean
          matched: boolean
          name_ok: boolean
        }[]
      }
      set_comment_hidden: {
        Args: { _comment_id: string; _hidden: boolean }
        Returns: boolean
      }
      set_post_hidden: {
        Args: { _hidden: boolean; _post_id: string }
        Returns: boolean
      }
      signup_club_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          city: string
          id: string
          name: string
        }[]
      }
      staff_registration_checks: {
        Args: { _ids: string[] }
        Returns: {
          birth_ok: boolean
          found: boolean
          lion_ok: boolean
          matched: boolean
          name_ok: boolean
          user_id: string
        }[]
      }
      staff_set_registration_status: {
        Args: { _status: string; _user_id: string }
        Returns: undefined
      }
      track_activity: { Args: { _seconds: number }; Returns: undefined }
      vf_apuracao: {
        Args: { _eleicao_id: string }
        Returns: {
          candidato: string
          candidatura_id: string
          cargo: string
          tipo: Database["public"]["Enums"]["vf_tipo_voto"]
          votos: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "member" | "moderator"
      election_status: "draft" | "open" | "closed"
      election_type: "single" | "yes_no" | "multiple_choice" | "multi_position"
      notification_type: "like" | "comment" | "message" | "approved" | "mention"
      profile_status: "pending" | "approved" | "rejected"
      vf_funcao_comissao: "presidente" | "vice_presidente" | "membro" | "vogal"
      vf_status_candidatura: "ativa" | "indeferida" | "desistencia"
      vf_status_eleicao:
        | "configurando"
        | "credenciamento"
        | "votacao_aberta"
        | "votacao_encerrada"
        | "apurada"
      vf_tipo_delegado: "titular" | "suplente" | "nato"
      vf_tipo_voto: "sim" | "nao" | "nulo" | "candidato"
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
      app_role: ["admin", "member", "moderator"],
      election_status: ["draft", "open", "closed"],
      election_type: ["single", "yes_no", "multiple_choice", "multi_position"],
      notification_type: ["like", "comment", "message", "approved", "mention"],
      profile_status: ["pending", "approved", "rejected"],
      vf_funcao_comissao: ["presidente", "vice_presidente", "membro", "vogal"],
      vf_status_candidatura: ["ativa", "indeferida", "desistencia"],
      vf_status_eleicao: [
        "configurando",
        "credenciamento",
        "votacao_aberta",
        "votacao_encerrada",
        "apurada",
      ],
      vf_tipo_delegado: ["titular", "suplente", "nato"],
      vf_tipo_voto: ["sim", "nao", "nulo", "candidato"],
    },
  },
} as const
