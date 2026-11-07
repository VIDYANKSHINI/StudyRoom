'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { ActionResult } from './auth'

async function getAuthAndGroup() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, groupId: null }

  const { data: member } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', user.id)
    .single()

  return { supabase, user, groupId: member?.group_id || null }
}

export async function startStudySession(): Promise<ActionResult<{ session_id: string; started_at: string }>> {
  const { supabase, user } = await getAuthAndGroup()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { data, error } = await supabase.rpc('start_study_session')

  if (error) return { success: false, error: error.message }

  const response = data as { error?: string; success?: boolean; session_id?: string; started_at?: string }
  if (response?.error) return { success: false, error: response.error }

  revalidatePath('/study-room')
  revalidatePath('/dashboard')
  return { success: true, data: { session_id: response.session_id!, started_at: response.started_at! } }
}

export async function pauseStudySession(): Promise<ActionResult<{ session_id: string; duration_seconds: number }>> {
  const { supabase, user } = await getAuthAndGroup()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { data, error } = await supabase.rpc('pause_study_session')

  if (error) return { success: false, error: error.message }

  const response = data as { error?: string; success?: boolean; session_id?: string; duration_seconds?: number }
  if (response?.error) return { success: false, error: response.error }

  revalidatePath('/study-room')
  revalidatePath('/dashboard')
  return { success: true, data: { session_id: response.session_id!, duration_seconds: response.duration_seconds! } }
}

export async function resumeStudySession(): Promise<ActionResult<{ session_id: string; started_at: string }>> {
  const { supabase, user } = await getAuthAndGroup()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { data, error } = await supabase.rpc('resume_study_session')

  if (error) return { success: false, error: error.message }

  const response = data as { error?: string; success?: boolean; session_id?: string; started_at?: string }
  if (response?.error) return { success: false, error: response.error }

  revalidatePath('/study-room')
  revalidatePath('/dashboard')
  return { success: true, data: { session_id: response.session_id!, started_at: response.started_at! } }
}

export async function endStudySession(): Promise<ActionResult<{ session_id: string; duration_seconds: number }>> {
  const { supabase, user } = await getAuthAndGroup()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { data, error } = await supabase.rpc('end_study_session')

  if (error) return { success: false, error: error.message }

  const response = data as { error?: string; success?: boolean; session_id?: string; duration_seconds?: number }
  if (response?.error) return { success: false, error: response.error }

  revalidatePath('/study-room')
  revalidatePath('/dashboard')
  return { success: true, data: { session_id: response.session_id!, duration_seconds: response.duration_seconds! } }
}

export async function getActiveStudySession() {
  const { supabase, user } = await getAuthAndGroup()
  if (!user) return null

  const { data } = await supabase
    .from('study_sessions')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single()

  return data
}

export async function getDailyStudyDuration(userId: string, date?: string) {
  const { supabase, user } = await getAuthAndGroup()
  if (!user) return 0

  const targetDate = date || new Date().toISOString().split('T')[0]

  const { data } = await supabase.rpc('get_daily_study_seconds', {
    p_user_id: userId,
    p_date: targetDate,
  })

  return (data as unknown as number) || 0
}

export async function getStudyHistory(days = 30) {
  const { supabase, user, groupId } = await getAuthAndGroup()
  if (!user || !groupId) return []

  const startDate = new Date()
  startDate.setDate(startDate.getDate() - days)

  const { data } = await supabase
    .from('study_sessions')
    .select('*')
    .eq('group_id', groupId)
    .gte('started_at', startDate.toISOString())
    .order('started_at', { ascending: false })

  return data || []
}

export async function getGroupStudySessions(date?: string) {
  const { supabase, user, groupId } = await getAuthAndGroup()
  if (!user || !groupId) return []

  const targetDate = date || new Date().toISOString().split('T')[0]

  const { data } = await supabase
    .from('study_sessions')
    .select('*')
    .eq('group_id', groupId)
    .gte('started_at', `${targetDate}T00:00:00Z`)
    .lte('started_at', `${targetDate}T23:59:59Z`)
    .order('started_at', { ascending: false })

  return data || []
}

export async function getActivityFeed(limit = 30) {
  const { supabase, user, groupId } = await getAuthAndGroup()
  if (!user || !groupId) return []

  const { data: rawEvents } = await supabase
    .from('study_events')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (!rawEvents || rawEvents.length === 0) return []

  const userIds = Array.from(new Set(rawEvents.map((e) => e.user_id)))
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .in('id', userIds)

  const profileMap = new Map((profiles || []).map((p) => [p.id, p]))

  return rawEvents.map((e) => ({
    ...e,
    profiles: profileMap.get(e.user_id) || {
      id: e.user_id,
      full_name: 'Member',
      avatar_url: null,
    },
  }))
}

