import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { GoalsView } from '@/components/goals/goals-view'
import { getTodayDate } from '@/lib/utils'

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

  // Fetch all members in this group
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

  // Fetch tasks for the selected date
  const { data: tasks } = await supabase
    .from('tasks')
    .select(`
      *,
      profiles (
        full_name,
        avatar_url
      )
    `)
    .eq('group_id', groupId)
    .or(`target_date.eq.${targetDate},and(target_date.is.null,created_at.gte.${targetDate}T00:00:00Z,created_at.lt.${targetDate}T23:59:59Z)`)
    .order('created_at', { ascending: true })

  const members = (rawMembers || []).map((m: any) => ({
    user_id: m.user_id,
    full_name: m.profiles?.full_name || 'Member',
    avatar_url: m.profiles?.avatar_url || null,
  }))

  return (
    <GoalsView
      groupId={groupId}
      tasks={tasks as any || []}
      members={members}
      currentUserId={user.id}
      selectedDate={targetDate}
    />
  )
}
