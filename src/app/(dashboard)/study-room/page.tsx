import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { StudyRoomView } from '@/components/study-room/study-room-view'
import { MemberData } from '@/components/dashboard/dashboard-view'
import { getTodayDate } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function StudyRoomPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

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

  // Fetch group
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

  // 2. Fetch active session for current user
  const { data: activeSession } = await supabase
    .from('study_sessions')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .maybeSingle()

  // 3. Fetch today's study sessions
  const { data: sessions } = await supabase
    .from('study_sessions')
    .select('*')
    .eq('group_id', groupId)
    .gte('started_at', `${today}T00:00:00Z`)

  // 4. Fetch today's tasks
  const { data: tasks } = await supabase
    .from('tasks')
    .select('*')
    .eq('group_id', groupId)
    .or(`target_date.eq.${today},target_date.is.null`)

  // 5. Fetch recent study events
  const { data: rawEvents } = await supabase
    .from('study_events')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: false })
    .limit(25)

  const events = (rawEvents || []).map((e: any) => ({
    ...e,
    profiles: profileMap.get(e.user_id) || {
      id: e.user_id,
      full_name: 'Member',
      avatar_url: null,
    },
  }))

  // Calculate member stats
  let myTodaySeconds = 0
  const members: MemberData[] = (rawMembers || []).map((m: any) => {
    const userSessions = (sessions || []).filter((s) => s.user_id === m.user_id)
    const userTasks = (tasks || []).filter((t) => t.user_id === m.user_id)
    const active = userSessions.find((s) => s.status === 'active')
    const completedTasksCount = userTasks.filter((t) => t.is_completed).length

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

    if (m.user_id === user.id) {
      myTodaySeconds = totalSeconds
    }

    let studyStatus: 'studying' | 'paused' | 'not_started' | 'completed' = 'not_started'
    if (active) {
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
      lastActivity: active?.started_at || null,
    }
  })

  return (
    <StudyRoomView
      group={group}
      members={members}
      activeSession={activeSession}
      currentUserId={user.id}
      todayStudySeconds={myTodaySeconds}
      events={events as any}
    />
  )
}
