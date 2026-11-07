import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { DashboardView, MemberData } from '@/components/dashboard/dashboard-view'
import { getTodayDate } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Get user's group membership
  const { data: member } = await supabase
    .from('group_members')
    .select('group_id, role')
    .eq('user_id', user.id)
    .single()

  if (!member) {
    redirect('/group')
  }

  const groupId = member.group_id
  const today = getTodayDate()

  // Fetch group data
  const { data: group } = await supabase
    .from('groups')
    .select('*')
    .eq('id', groupId)
    .single()

  if (!group) {
    redirect('/group')
  }

  // 1. Fetch group members safely
  const { data: rawMembers } = await supabase
    .from('group_members')
    .select('id, user_id, role, joined_at')
    .eq('group_id', groupId)

  const memberUserIds = (rawMembers || []).map((m: any) => m.user_id)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, timezone')
    .in('id', memberUserIds.length > 0 ? memberUserIds : [user.id])

  const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]))

  // 2. Fetch today's study sessions for this group
  const { data: sessions } = await supabase
    .from('study_sessions')
    .select('*')
    .eq('group_id', groupId)
    .gte('started_at', `${today}T00:00:00Z`)

  // 3. Fetch today's tasks for this group
  const { data: rawTasks } = await supabase
    .from('tasks')
    .select('*')
    .eq('group_id', groupId)
    .or(`target_date.eq.${today},target_date.is.null`)
    .order('created_at', { ascending: true })

  const tasks = (rawTasks || []).map((t: any) => ({
    ...t,
    profiles: {
      full_name: profileMap.get(t.user_id)?.full_name || 'Member',
      avatar_url: profileMap.get(t.user_id)?.avatar_url || null,
    },
  }))

  // 4. Fetch recent study events
  const { data: rawEvents } = await supabase
    .from('study_events')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: false })
    .limit(20)

  const events = (rawEvents || []).map((e: any) => ({
    ...e,
    profiles: profileMap.get(e.user_id) || {
      id: e.user_id,
      full_name: 'Member',
      avatar_url: null,
    },
  }))

  // Process members with calculated study times and statuses
  const members: MemberData[] = (rawMembers || []).map((m: any) => {
    const userSessions = (sessions || []).filter((s) => s.user_id === m.user_id)
    const userTasks = (rawTasks || []).filter((t) => t.user_id === m.user_id)
    const activeSession = userSessions.find((s) => s.status === 'active')
    const completedTasksCount = userTasks.filter((t) => t.is_completed).length

    // Calculate today's study seconds
    let totalSeconds = 0
    userSessions.forEach((s) => {
      if (s.status === 'active' && s.started_at) {
        const elapsed = Math.floor(
          (Date.now() - new Date(s.started_at).getTime()) / 1000
        )
        totalSeconds += Math.max(0, elapsed)
      } else {
        totalSeconds += s.duration_seconds || 0
      }
    })

    // Determine current status
    let studyStatus: 'studying' | 'paused' | 'not_started' | 'completed' = 'not_started'
    if (activeSession) {
      studyStatus = 'studying'
    } else {
      const lastSession = userSessions[userSessions.length - 1]
      if (lastSession?.status === 'paused') {
        studyStatus = 'paused'
      } else if (userTasks.length > 0 && completedTasksCount === userTasks.length) {
        studyStatus = 'completed'
      } else if (totalSeconds > 0) {
        studyStatus = 'paused'
      }
    }

    const lastActivity =
      activeSession?.started_at ||
      userSessions[userSessions.length - 1]?.ended_at ||
      userSessions[userSessions.length - 1]?.started_at ||
      null

    return {
      id: m.id,
      user_id: m.user_id,
      role: m.role,
      profiles: profileMap.get(m.user_id) || {
        id: m.user_id,
        full_name: 'Member',
        avatar_url: null,
        timezone: 'Asia/Kolkata',
      },
      todaySeconds: totalSeconds,
      studyStatus,
      completedTasks: completedTasksCount,
      totalTasks: userTasks.length,
      lastActivity,
    }
  })

  return (
    <DashboardView
      initialGroup={group}
      initialMembers={members}
      initialTasks={tasks as any}
      initialEvents={events as any}
      currentUserId={user.id}
      todayDate={today}
    />
  )
}
