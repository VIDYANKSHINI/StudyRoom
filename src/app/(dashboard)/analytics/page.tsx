import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AnalyticsView } from '@/components/analytics/analytics-view'

export const dynamic = 'force-dynamic'

export default async function AnalyticsPage() {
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

  // Fetch group members safely without nested PostgREST profiles join
  const { data: rawMembers } = await supabase
    .from('group_members')
    .select('user_id')
    .eq('group_id', groupId)

  const memberUserIds = (rawMembers || []).map((m: { user_id: string }) => m.user_id)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', memberUserIds.length > 0 ? memberUserIds : [user.id])

  const profileMap = new Map<string, { id: string; full_name: string }>(
    (profiles || []).map((p: { id: string; full_name: string }) => [p.id, p])
  )

  // Fetch all sessions for group
  const { data: sessions } = await supabase
    .from('study_sessions')
    .select('user_id, duration_seconds, started_at')
    .eq('group_id', groupId)

  // Fetch all tasks for group
  const { data: tasks } = await supabase
    .from('tasks')
    .select('user_id, is_completed')
    .eq('group_id', groupId)

  // Process data per member
  const totalTasksCount = tasks?.length || 0
  const completedTasksCount = tasks?.filter((t) => t.is_completed).length || 0

  const members = (rawMembers || []).map((m: { user_id: string }) => {
    const userSessions = (sessions || []).filter((s) => s.user_id === m.user_id)
    const userTasks = (tasks || []).filter((t) => t.user_id === m.user_id)
    const uStudy = userSessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0)
    const profile = profileMap.get(m.user_id)

    return {
      user_id: m.user_id,
      full_name: profile?.full_name || 'Member',
      total_study_seconds: uStudy,
      total_tasks: userTasks.length,
      completed_tasks: userTasks.filter((t) => t.is_completed).length,
    }
  })

  const totalStudySeconds = members.reduce((acc, m) => acc + m.total_study_seconds, 0)

  return (
    <AnalyticsView
      members={members}
      dailyTrends={[]}
      totalStudySeconds={totalStudySeconds}
      totalTasks={totalTasksCount}
      completedTasks={completedTasksCount}
    />
  )
}

