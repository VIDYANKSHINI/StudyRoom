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

  const { data: members } = await supabase
    .from('group_members')
    .select('user_id, profiles(full_name)')
    .eq('group_id', groupId)

  if (!members) return []

  const results = await Promise.all(
    members.map(async (member) => {
      const { data: tasks } = await supabase
        .from('tasks')
        .select('id, is_completed')
        .eq('group_id', groupId)
        .eq('user_id', member.user_id)

      const total = tasks?.length || 0
      const completed = tasks?.filter(t => t.is_completed).length || 0

      return {
        user_id: member.user_id,
        full_name: (member.profiles as unknown as { full_name: string })?.full_name || 'Unknown',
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

  const [sessionsRes, tasksRes, eventsRes] = await Promise.all([
    supabase
      .from('study_sessions')
      .select('*, profiles(full_name, avatar_url)')
      .eq('group_id', groupId)
      .gte('started_at', `${date}T00:00:00Z`)
      .lte('started_at', `${date}T23:59:59Z`)
      .order('started_at', { ascending: true }),
    supabase
      .from('tasks')
      .select('*, profiles(full_name, avatar_url)')
      .eq('group_id', groupId)
      .or(`target_date.eq.${date},and(target_date.is.null,created_at.gte.${date}T00:00:00Z,created_at.lt.${date}T23:59:59Z)`)
      .order('user_id', { ascending: true }),
    supabase
      .from('study_events')
      .select('*, profiles(full_name, avatar_url)')
      .eq('group_id', groupId)
      .gte('created_at', `${date}T00:00:00Z`)
      .lte('created_at', `${date}T23:59:59Z`)
      .order('created_at', { ascending: true }),
  ])

  return {
    sessions: sessionsRes.data || [],
    tasks: tasksRes.data || [],
    events: eventsRes.data || [],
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

