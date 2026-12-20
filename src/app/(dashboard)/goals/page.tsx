import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { GoalsView } from '@/components/goals/goals-view'
import { getTodayDate } from '@/lib/utils'
import type { Profile, Task } from '@/types/database.types'

export const dynamic = 'force-dynamic'

interface GoalsPageProps {
  searchParams: Promise<{ date?: string }>
}

export default async function GoalsPage({ searchParams }: GoalsPageProps) {
  const params = await searchParams
  const today = getTodayDate()
  const targetDate = params.date || today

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
    .select('user_id')
    .eq('group_id', groupId)

  const memberIds = (rawMembers || []).map((m: { user_id: string }) => m.user_id)

  // 2. Fetch profiles for group members
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .in('id', memberIds.length > 0 ? memberIds : [user.id])

  const profileMap = new Map<string, Pick<Profile, 'id' | 'full_name' | 'avatar_url'>>(
    (profiles || []).map((p: Pick<Profile, 'id' | 'full_name' | 'avatar_url'>) => [p.id, p])
  )

  const members = (memberIds || []).map((uid: string) => ({
    user_id: uid,
    full_name: profileMap.get(uid)?.full_name || 'Member',
    avatar_url: profileMap.get(uid)?.avatar_url || null,
  }))

  // 3. Fetch tasks for selected date (use select('*') to avoid PostgREST foreign key embedding errors)
  const { data: rawTasks, error: tasksError } = await supabase
    .from('tasks')
    .select('*')
    .eq('group_id', groupId)
    .or(`target_date.eq.${targetDate},and(target_date.is.null,created_at.gte.${targetDate}T00:00:00Z,created_at.lt.${targetDate}T23:59:59Z)`)
    .order('created_at', { ascending: true })

  if (tasksError) {
    console.error('Error fetching tasks for goals page:', tasksError)
  }

  // 4. Enrich tasks with profile info
  const enrichedTasks: (Task & { profiles: { full_name: string; avatar_url: string | null } })[] = (
    (rawTasks as Task[] | null) || []
  ).map((t) => ({
    ...t,
    profiles: {
      full_name: profileMap.get(t.user_id)?.full_name || 'Member',
      avatar_url: profileMap.get(t.user_id)?.avatar_url || null,
    },
  }))

  return (
    <GoalsView
      groupId={groupId}
      tasks={enrichedTasks}
      members={members}
      currentUserId={user.id}
      selectedDate={targetDate}
    />
  )
}
