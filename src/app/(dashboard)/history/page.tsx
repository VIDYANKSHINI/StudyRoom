import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { HistoryView } from '@/components/history/history-view'
import { getTodayDate } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface HistoryPageProps {
  searchParams: Promise<{ date?: string; year?: string; month?: string }>
}

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const params = await searchParams
  const today = getTodayDate()
  const todayObj = new Date()
  const year = params.year ? parseInt(params.year, 10) : todayObj.getFullYear()
  const month = params.month ? parseInt(params.month, 10) : todayObj.getMonth() + 1
  const selectedDate = params.date || today

  // Calculate yesterday date string
  const yesterdayObj = new Date()
  yesterdayObj.setDate(yesterdayObj.getDate() - 1)
  const yesterday = yesterdayObj.toISOString().split('T')[0]

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: member } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', user.id)
    .single()

  if (!member) {
    redirect('/group')
  }

  const groupId = member.group_id

  // 1. Fetch group members
  const { data: rawMembers } = await supabase
    .from('group_members')
    .select(`
      user_id,
      profiles (
        full_name,
        avatar_url
      )
    `)
    .eq('group_id', groupId)

  // 2. Fetch today & yesterday sessions to calculate overview cards
  const { data: recentSessions } = await supabase
    .from('study_sessions')
    .select('user_id, duration_seconds, started_at')
    .eq('group_id', groupId)
    .gte('started_at', `${yesterday}T00:00:00Z`)

  const membersOverview = (rawMembers || []).map((m: any) => {
    let todaySecs = 0
    let yesterdaySecs = 0

    recentSessions?.forEach((s) => {
      if (s.user_id === m.user_id) {
        const sDate = s.started_at.split('T')[0]
        if (sDate === today) todaySecs += s.duration_seconds || 0
        if (sDate === yesterday) yesterdaySecs += s.duration_seconds || 0
      }
    })

    return {
      user_id: m.user_id,
      full_name: m.profiles?.full_name || 'Member',
      avatar_url: m.profiles?.avatar_url || null,
      todaySeconds: todaySecs,
      yesterdaySeconds: yesterdaySecs,
    }
  })

  // 3. Fetch monthly sessions to generate calendar indicators
  const monthStartDate = `${year}-${String(month).padStart(2, '0')}-01T00:00:00Z`
  const lastDay = new Date(year, month, 0).getDate()
  const monthEndDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}T23:59:59Z`

  const { data: monthSessions } = await supabase
    .from('study_sessions')
    .select('started_at, duration_seconds')
    .eq('group_id', groupId)
    .gte('started_at', monthStartDate)
    .lte('started_at', monthEndDate)

  const monthActivityMap: Record<string, number> = {}
  monthSessions?.forEach((s) => {
    const dStr = s.started_at.split('T')[0]
    monthActivityMap[dStr] = (monthActivityMap[dStr] || 0) + (s.duration_seconds || 0)
  })

  // 4. Fetch details for selected date: sessions, tasks, events
  const [dateSessionsRes, dateTasksRes, dateEventsRes] = await Promise.all([
    supabase
      .from('study_sessions')
      .select(`
        *,
        profiles (
          full_name,
          avatar_url
        )
      `)
      .eq('group_id', groupId)
      .gte('started_at', `${selectedDate}T00:00:00Z`)
      .lte('started_at', `${selectedDate}T23:59:59Z`)
      .order('started_at', { ascending: true }),

    supabase
      .from('tasks')
      .select(`
        *,
        profiles (
          full_name,
          avatar_url
        )
      `)
      .eq('group_id', groupId)
      .or(`target_date.eq.${selectedDate},and(target_date.is.null,created_at.gte.${selectedDate}T00:00:00Z,created_at.lt.${selectedDate}T23:59:59Z)`)
      .order('created_at', { ascending: true }),

    supabase
      .from('study_events')
      .select(`
        *,
        profiles (
          id,
          full_name,
          avatar_url
        )
      `)
      .eq('group_id', groupId)
      .gte('created_at', `${selectedDate}T00:00:00Z`)
      .lte('created_at', `${selectedDate}T23:59:59Z`)
      .order('created_at', { ascending: false }),
  ])

  return (
    <HistoryView
      currentDate={selectedDate}
      members={membersOverview}
      daySessions={dateSessionsRes.data as any || []}
      dayTasks={dateTasksRes.data as any || []}
      dayEvents={dateEventsRes.data as any || []}
      monthActivityMap={monthActivityMap}
      initialYear={year}
      initialMonth={month}
    />
  )
}
