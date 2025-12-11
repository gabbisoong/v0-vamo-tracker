export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// Custom type aliases for better DX
export type EvidenceType = 'text' | 'image' | 'link' | 'screenshot' | 'note'
export type RelationshipType = 'know-well' | 'talked-once' | 'dont-know'
export type StageType = 'setup-call' | 'discovery' | 'demo' | 'pricing' | 'secured' | 'did-not-close'

export type Database = {
  public: {
    Tables: {
      evidence: {
        Row: {
          content: string
          created_at: string
          date: string
          id: string
          timestamp: string
          type: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          date: string
          id?: string
          timestamp?: string
          type: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          date?: string
          id?: string
          timestamp?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          created_at: string
          id: string
          name: string
          reason: string | null
          relationship: string
          stage: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          reason?: string | null
          relationship: string
          stage: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          reason?: string | null
          relationship?: string
          stage?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      potential_customers: {
        Row: {
          background: string | null
          created_at: string
          id: string
          is_template: boolean
          name: string
          reason: string | null
        }
        Insert: {
          background?: string | null
          created_at?: string
          id?: string
          is_template?: boolean
          name: string
          reason?: string | null
        }
        Update: {
          background?: string | null
          created_at?: string
          id?: string
          is_template?: boolean
          name?: string
          reason?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar: string | null
          created_at: string
          email: string | null
          github_url: string | null
          id: string
          is_hermes: boolean
          linkedin_url: string | null
          location: string | null
          name: string
          phone: string | null
          role: string | null
          timezone: string | null
          twitter_url: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar?: string | null
          created_at?: string
          email?: string | null
          github_url?: string | null
          id?: string
          is_hermes?: boolean
          linkedin_url?: string | null
          location?: string | null
          name?: string
          phone?: string | null
          role?: string | null
          timezone?: string | null
          twitter_url?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar?: string | null
          created_at?: string
          email?: string | null
          github_url?: string | null
          id?: string
          is_hermes?: boolean
          linkedin_url?: string | null
          location?: string | null
          name?: string
          phone?: string | null
          role?: string | null
          timezone?: string | null
          twitter_url?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_reveals: {
        Row: {
          customer_id: string
          id: string
          revealed_at: string
          user_id: string
        }
        Insert: {
          customer_id: string
          id?: string
          revealed_at?: string
          user_id: string
        }
        Update: {
          customer_id?: string
          id?: string
          revealed_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_reveals_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "potential_customers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_stats: {
        Row: {
          created_at: string
          find_customers_unlocked: boolean
          has_seen_onboarding: boolean
          id: string
          last_commit_date: string | null
          pineapples: number
          reddit_page_unlocked: boolean
          streak: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          find_customers_unlocked?: boolean
          has_seen_onboarding?: boolean
          id?: string
          last_commit_date?: string | null
          pineapples?: number
          reddit_page_unlocked?: boolean
          streak?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          find_customers_unlocked?: boolean
          has_seen_onboarding?: boolean
          id?: string
          last_commit_date?: string | null
          pineapples?: number
          reddit_page_unlocked?: boolean
          streak?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      users_overview: {
        Row: {
          created_at: string | null
          email: string | null
          last_commit_date: string | null
          pineapples: number | null
          streak: number | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      is_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Helper types for easier usage
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type InsertTables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert']
export type UpdateTables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update']

// Convenience exports with proper typing
export type Profile = Tables<'profiles'>
export type UserStats = Tables<'user_stats'>
export type PotentialCustomer = Tables<'potential_customers'>
export type UserReveal = Tables<'user_reveals'>

// Custom typed versions for stricter type safety
export interface Evidence {
  id: string
  user_id: string
  type: EvidenceType
  content: string
  date: string
  timestamp: string
  created_at: string
}

export interface Lead {
  id: string
  user_id: string
  name: string
  relationship: RelationshipType
  reason: string | null
  stage: StageType
  created_at: string
  updated_at: string
}
