export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type EvidenceType = 'text' | 'image' | 'link' | 'screenshot' | 'note'
export type RelationshipType = 'know-well' | 'talked-once' | 'dont-know'
export type StageType = 'setup-call' | 'discovery' | 'demo' | 'pricing' | 'secured' | 'did-not-close'

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          user_id: string
          name: string
          avatar?: string
          is_hermes: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name?: string
          avatar?: string
          is_hermes?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          avatar?: string
          is_hermes?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_stats: {
        Row: {
          id: string
          user_id: string
          streak: number
          last_commit_date: string | null
          pineapples: number
          reddit_page_unlocked: boolean
          find_customers_unlocked: boolean
          has_seen_onboarding: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          streak?: number
          last_commit_date?: string | null
          pineapples?: number
          reddit_page_unlocked?: boolean
          find_customers_unlocked?: boolean
          has_seen_onboarding?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          streak?: number
          last_commit_date?: string | null
          pineapples?: number
          reddit_page_unlocked?: boolean
          find_customers_unlocked?: boolean
          has_seen_onboarding?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'user_stats_user_id_fkey'
            columns: ['user_id']
            isOneToOne: true
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      evidence: {
        Row: {
          id: string
          user_id: string
          type: EvidenceType
          content: string
          date: string
          timestamp: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: EvidenceType
          content: string
          date: string
          timestamp?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: EvidenceType
          content?: string
          date?: string
          timestamp?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'evidence_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      leads: {
        Row: {
          id: string
          user_id: string
          name: string
          relationship: RelationshipType
          reason: string | null
          stage: StageType
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          relationship: RelationshipType
          reason?: string | null
          stage: StageType
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          relationship?: RelationshipType
          reason?: string | null
          stage?: StageType
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'leads_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      potential_customers: {
        Row: {
          id: string
          name: string
          background: string | null
          reason: string | null
          is_template: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          background?: string | null
          reason?: string | null
          is_template?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          background?: string | null
          reason?: string | null
          is_template?: boolean
          created_at?: string
        }
        Relationships: []
      }
      user_reveals: {
        Row: {
          id: string
          user_id: string
          customer_id: string
          revealed_at: string
        }
        Insert: {
          id?: string
          user_id: string
          customer_id: string
          revealed_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          customer_id?: string
          revealed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'user_reveals_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'user_reveals_customer_id_fkey'
            columns: ['customer_id']
            isOneToOne: false
            referencedRelation: 'potential_customers'
            referencedColumns: ['id']
          }
        ]
      }
    }
    Views: {
      users_overview: {
        Row: {
          user_id: string
          email: string
          streak: number
          pineapples: number
          last_commit_date: string | null
          created_at: string
        }
      }
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      evidence_type: EvidenceType
      relationship_type: RelationshipType
      stage_type: StageType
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

// Convenience exports
export type Profile = Tables<'profiles'>
export type UserStats = Tables<'user_stats'>
export type Evidence = Tables<'evidence'>
export type Lead = Tables<'leads'>
export type PotentialCustomer = Tables<'potential_customers'>
export type UserReveal = Tables<'user_reveals'>
