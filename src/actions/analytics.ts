'use server'

import { createClient } from '@/lib/supabase/server'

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

export async function getGroupAnalytics(days = 30) {
  const { supabase, user, groupId } = await getAuthAndGroup()
  if (!user || !groupId) return null

  const { data, error } = await supabase.rpc('get_group_analytics', {
    p_days: days,
  })

  if (error) return null
  return data
}

export async function getDailyAnalytics(days = 7) {
  const { supabase, user, groupId } = await getAuthAndGroup()
  if (!user || !groupId) return []

  const startDate = new Date()
  startDate.setDate(startDate.getDate() - days)

  // Get study sessions grouped by date and user
  const { data: sessions } = await supabase
    .from('study_sessions')
    .select('user_id, started_at, duration_seconds, status')
    .eq('group_id', groupId)
    .gte('started_at', startDate.toISOString())
    .in('status', ['paused', 'ended'])
    .order('started_at', { ascending: true })

  if (!sessions) return []

  // Aggregate by date and user
  const aggregated: Record<string, Record<string, number>> = {}

  sessions.forEach(session => {
    const date = session.started_at.split('T')[0]
    if (!aggregated[date]) aggregated[date] = {}
    if (!aggregated[date][session.user_id]) aggregated[date][session.user_id] = 0
    aggregated[date][session.user_id] += session.duration_seconds || 0
  })

  return Object.entries(aggregated).map(([date, users]) => ({
    date,
    ...users,
  }))
}

export async function getWeeklyAnalytics() {
  return getDailyAnalytics(7)
}

export async function getMonthlyAnalytics() {
  return getDailyAnalytics(30)
}

export async function getTaskAnalytics() {
  const { supabase, user, groupId } = await getAuthAndGroup()
  if (!user || !groupId) return []

  const { data: memberRows } = await supabase
    .from('group_members')
    .select('user_id')
    .eq('group_id', groupId)

  if (!memberRows || memberRows.length === 0) return []

  const memberIds = memberRows.map((m) => m.user_id)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', memberIds)

  const profileMap = new Map((profiles || []).map((p) => [p.id, p.full_name]))

  const results = await Promise.all(
    memberRows.map(async (member) => {
      const { data: tasks } = await supabase
        .from('tasks')
        .select('id, is_completed')
        .eq('group_id', groupId)
        .eq('user_id', member.user_id)

      const total = tasks?.length || 0
      const completed = tasks?.filter(t => t.is_completed).length || 0

      return {
        user_id: member.user_id,
        full_name: profileMap.get(member.user_id) || 'Member',
        total,
        completed,
        pending: total - completed,
        completion_rate: total > 0 ? Math.round((completed / total) * 100) : 0,
      }
    })
  )

  return results
}

export async function getHistoryByDate(date: string) {
  const { supabase, user, groupId } = await getAuthAndGroup()
  if (!user || !groupId) return null

  const [rawSessionsRes, rawTasksRes, rawEventsRes] = await Promise.all([
    supabase
      .from('study_sessions')
      .select('*')
      .eq('group_id', groupId)
      .gte('started_at', `${date}T00:00:00Z`)
      .lte('started_at', `${date}T23:59:59Z`)
      .order('started_at', { ascending: true }),
    supabase
      .from('tasks')
      .select('*')
      .eq('group_id', groupId)
      .or(`target_date.eq.${date},and(target_date.is.null,created_at.gte.${date}T00:00:00Z,created_at.lt.${date}T23:59:59Z)`)
      .order('user_id', { ascending: true }),
    supabase
      .from('study_events')
      .select('*')
      .eq('group_id', groupId)
      .gte('created_at', `${date}T00:00:00Z`)
      .lte('created_at', `${date}T23:59:59Z`)
      .order('created_at', { ascending: true }),
  ])

  // Get member profiles
  const { data: rawMembers } = await supabase
    .from('group_members')
    .select('user_id')
    .eq('group_id', groupId)

  const memberIds = (rawMembers || []).map((m: { user_id: string }) => m.user_id)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .in('id', memberIds.length > 0 ? memberIds : [user.id])

  const profileMap = new Map(
    (profiles || []).map((p: { id: string; full_name: string; avatar_url: string | null }) => [p.id, p])
  )

  const sessions = (rawSessionsRes.data || []).map((s: { user_id: string; [key: string]: unknown }) => ({
    ...s,
    profiles: profileMap.get(s.user_id) || { full_name: 'Member', avatar_url: null },
  }))

  const tasks = (rawTasksRes.data || []).map((t: { user_id: string; [key: string]: unknown }) => ({
    ...t,
    profiles: profileMap.get(t.user_id) || { full_name: 'Member', avatar_url: null },
  }))

  const events = (rawEventsRes.data || []).map((e: { user_id: string; [key: string]: unknown }) => ({
    ...e,
    profiles: profileMap.get(e.user_id) || { full_name: 'Member', avatar_url: null },
  }))

  return {
    sessions,
    tasks,
    events,
  }
}

export async function getCalendarData(year: number, month: number) {
  const { supabase, user, groupId } = await getAuthAndGroup()
  if (!user || !groupId) return []

  const startDate = new Date(year, month - 1, 1).toISOString()
  const endDate = new Date(year, month, 0, 23, 59, 59).toISOString()

  const { data: sessions } = await supabase
    .from('study_sessions')
    .select('user_id, started_at, duration_seconds, status')
    .eq('group_id', groupId)
    .gte('started_at', startDate)
    .lte('started_at', endDate)
    .in('status', ['paused', 'ended'])

  // Group by date
  const byDate: Record<string, number> = {}

  sessions?.forEach(session => {
    const date = session.started_at.split('T')[0]
    if (!byDate[date]) byDate[date] = 0
    byDate[date] += session.duration_seconds || 0
  })

  return Object.entries(byDate).map(([date, seconds]) => ({ date, seconds }))
}

