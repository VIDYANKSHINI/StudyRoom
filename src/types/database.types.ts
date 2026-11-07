// ============================================================
// ThreeFold - Database Type Definitions
// Generated from Supabase schema
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string
          avatar_url: string | null
          timezone: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name: string
          avatar_url?: string | null
          timezone?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          avatar_url?: string | null
          timezone?: string
          updated_at?: string
        }
      }
      groups: {
        Row: {
          id: string
          name: string
          invite_code: string
          created_by: string
          timezone: string
          max_members: number
          meet_url: string | null
          meet_url_updated_by: string | null
          meet_url_updated_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          invite_code: string
          created_by: string
          timezone?: string
          max_members?: number
          meet_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          invite_code?: string
          timezone?: string
          meet_url?: string | null
          meet_url_updated_by?: string | null
          meet_url_updated_at?: string | null
          updated_at?: string
        }
      }
      group_members: {
        Row: {
          id: string
          group_id: string
          user_id: string
          role: 'owner' | 'member'
          joined_at: string
        }
        Insert: {
          id?: string
          group_id: string
          user_id: string
          role?: 'owner' | 'member'
          joined_at?: string
        }
        Update: {
          role?: 'owner' | 'member'
        }
      }
      daily_goals: {
        Row: {
          id: string
          group_id: string
          user_id: string
          goal_date: string
          title: string
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          group_id: string
          user_id: string
          goal_date: string
          title: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          goal_date?: string
          title?: string
          description?: string | null
          updated_at?: string
        }
      }
      tasks: {
        Row: {
          id: string
          group_id: string
          user_id: string
          daily_goal_id: string | null
          title: string
          description: string | null
          subject: string | null
          priority: 'low' | 'medium' | 'high'
          estimated_minutes: number | null
          is_completed: boolean
          completed_at: string | null
          target_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          group_id: string
          user_id: string
          daily_goal_id?: string | null
          title: string
          description?: string | null
          subject?: string | null
          priority?: 'low' | 'medium' | 'high'
          estimated_minutes?: number | null
          is_completed?: boolean
          completed_at?: string | null
          target_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          title?: string
          description?: string | null
          subject?: string | null
          priority?: 'low' | 'medium' | 'high'
          estimated_minutes?: number | null
          is_completed?: boolean
          completed_at?: string | null
          target_date?: string | null
          updated_at?: string
        }
      }
      study_sessions: {
        Row: {
          id: string
          group_id: string
          user_id: string
          started_at: string
          ended_at: string | null
          duration_seconds: number | null
          status: 'active' | 'paused' | 'ended'
          created_at: string
        }
        Insert: {
          id?: string
          group_id: string
          user_id: string
          started_at?: string
          ended_at?: string | null
          duration_seconds?: number | null
          status?: 'active' | 'paused' | 'ended'
          created_at?: string
        }
        Update: {
          ended_at?: string | null
          duration_seconds?: number | null
          status?: 'active' | 'paused' | 'ended'
        }
      }
      study_events: {
        Row: {
          id: string
          group_id: string
          user_id: string
          session_id: string | null
          event_type: StudyEventType
          metadata: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          group_id: string
          user_id: string
          session_id?: string | null
          event_type: StudyEventType
          metadata?: Json | null
          created_at?: string
        }
        Update: never
      }
      daily_summaries: {
        Row: {
          id: string
          group_id: string
          user_id: string
          summary_date: string
          total_study_seconds: number
          completed_tasks: number
          total_tasks: number
          updated_at: string
        }
        Insert: {
          id?: string
          group_id: string
          user_id: string
          summary_date: string
          total_study_seconds?: number
          completed_tasks?: number
          total_tasks?: number
          updated_at?: string
        }
        Update: {
          total_study_seconds?: number
          completed_tasks?: number
          total_tasks?: number
          updated_at?: string
        }
      }
    }
    Functions: {
      create_group_with_member: {
        Args: { p_name: string; p_invite_code: string }
        Returns: Json
      }
      join_group_with_code: {
        Args: { p_invite_code: string }
        Returns: Json
      }
      start_study_session: {
        Args: Record<string, never>
        Returns: Json
      }
      pause_study_session: {
        Args: Record<string, never>
        Returns: Json
      }
      resume_study_session: {
        Args: Record<string, never>
        Returns: Json
      }
      end_study_session: {
        Args: Record<string, never>
        Returns: Json
      }
      get_daily_study_seconds: {
        Args: { p_user_id: string; p_date: string }
        Returns: number
      }
      toggle_task_completion: {
        Args: { p_task_id: string; p_is_completed: boolean }
        Returns: Json
      }
      update_meet_url: {
        Args: { p_meet_url: string }
        Returns: Json
      }
      get_group_analytics: {
        Args: { p_days?: number }
        Returns: Json
      }
      get_my_group_id: {
        Args: Record<string, never>
        Returns: string | null
      }
    }
  }
}

export type StudyEventType =
  | 'study_started'
  | 'study_paused'
  | 'study_resumed'
  | 'study_ended'
  | 'task_completed'
  | 'task_added'
  | 'task_updated'
  | 'meet_updated'
  | 'member_joined'

// Convenience types
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Group = Database['public']['Tables']['groups']['Row']
export type GroupMember = Database['public']['Tables']['group_members']['Row']
export type DailyGoal = Database['public']['Tables']['daily_goals']['Row']
export type Task = Database['public']['Tables']['tasks']['Row']
export type StudySession = Database['public']['Tables']['study_sessions']['Row']
export type StudyEvent = Database['public']['Tables']['study_events']['Row']
export type DailySummary = Database['public']['Tables']['daily_summaries']['Row']

// Extended types with joins
export type ProfileWithMember = Profile & {
  group_members: GroupMember | null
}

export type MemberWithProfile = GroupMember & {
  profiles: Profile
}

export type TaskWithProfile = Task & {
  profiles: Profile
}

export type StudyEventWithProfile = StudyEvent & {
  profiles: Profile
}

export type MemberStudyStatus = {
  user_id: string
  profile: Profile
  active_session: StudySession | null
  today_seconds: number
  completed_tasks: number
  total_tasks: number
  status: 'studying' | 'paused' | 'not_started' | 'completed'
}

export type DashboardData = {
  group: Group
  members: MemberStudyStatus[]
  my_tasks: Task[]
  recent_events: StudyEventWithProfile[]
}

export type AnalyticsData = {
  daily_study: Array<{
    date: string
    user_id: string
    total_seconds: number
  }>
  task_stats: Array<{
    user_id: string
    total: number
    completed: number
  }>
}

