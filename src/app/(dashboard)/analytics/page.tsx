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

  // Fetch group members
  const { data: rawMembers } = await supabase
    .from('group_members')
    .select(`
      user_id,
      profiles (
        full_name
      )
    `)
    .eq('group_id', groupId)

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
  let totalStudySeconds = 0
  let totalTasksCount = tasks?.length || 0
  let completedTasksCount = tasks?.filter((t) => t.is_completed).length || 0

  const members = (rawMembers || []).map((m: any) => {
    const userSessions = (sessions || []).filter((s) => s.user_id === m.user_id)
    const userTasks = (tasks || []).filter((t) => t.user_id === m.user_id)
    const uStudy = userSessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0)
    totalStudySeconds += uStudy

    return {
      user_id: m.user_id,
      full_name: m.profiles?.full_name || 'Member',
      total_study_seconds: uStudy,
      total_tasks: userTasks.length,
      completed_tasks: userTasks.filter((t) => t.is_completed).length,
    }
  })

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

