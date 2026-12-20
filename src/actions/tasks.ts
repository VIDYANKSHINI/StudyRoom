'use server'

import { createClient } from '@/lib/supabase/server'
import { taskSchema, dailyGoalSchema } from '@/lib/validations'
import { revalidatePath } from 'next/cache'
import type { ZodError } from 'zod'
import { ActionResult } from './auth'
import { Task, DailyGoal } from '@/types/database.types'

function getZodErrorMessage(error: ZodError): string {
  return error.issues[0]?.message || 'Invalid input data'
}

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

// ============================================================
// DAILY GOALS
// ============================================================
export async function createDailyGoal(formData: FormData): Promise<ActionResult<DailyGoal>> {
  const { supabase, user, groupId } = await getAuthAndGroup()

  if (!user || !groupId) return { success: false, error: 'Not authenticated or not in a group' }

  const raw = {
    title: formData.get('title') as string,
    description: formData.get('description') as string || undefined,
    goal_date: formData.get('goal_date') as string,
  }

  const result = dailyGoalSchema.safeParse(raw)
  if (!result.success) {
    return { success: false, error: getZodErrorMessage(result.error) }
  }

  const { data, error } = await supabase
    .from('daily_goals')
    .insert({
      group_id: groupId,
      user_id: user.id,
      ...result.data,
    })
    .select()
    .single()

  if (error) return { success: false, error: error.message }

  revalidatePath('/goals')
  return { success: true, data: data as DailyGoal }
}

export async function getDailyGoals(date?: string) {
  const { supabase, user, groupId } = await getAuthAndGroup()

  if (!user || !groupId) return []

  const targetDate = date || new Date().toISOString().split('T')[0]

  const { data } = await supabase
    .from('daily_goals')
    .select(`
      *,
      tasks(*)
    `)
    .eq('group_id', groupId)
    .eq('goal_date', targetDate)
    .order('created_at', { ascending: true })

  return data || []
}

// ============================================================
// TASKS
// ============================================================
export async function createTask(formData: FormData): Promise<ActionResult<Task>> {
  const { supabase, user, groupId } = await getAuthAndGroup()

  if (!user || !groupId) return { success: false, error: 'Not authenticated or not in a group' }

  const raw = {
    title: formData.get('title') as string,
    description: formData.get('description') as string || undefined,
    subject: formData.get('subject') as string || undefined,
    priority: formData.get('priority') as 'low' | 'medium' | 'high' || 'medium',
    estimated_minutes: formData.get('estimated_minutes') ? Number(formData.get('estimated_minutes')) : undefined,
    target_date: formData.get('target_date') as string || undefined,
  }

  const result = taskSchema.safeParse(raw)
  if (!result.success) {
    return { success: false, error: getZodErrorMessage(result.error) }
  }

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      group_id: groupId,
      user_id: user.id,
      ...result.data,
    })
    .select()
    .single()

  if (error) return { success: false, error: error.message }

  // Log event
  await supabase.from('study_events').insert({
    group_id: groupId,
    user_id: user.id,
    event_type: 'task_added',
    metadata: { task_id: data.id, task_title: data.title },
  })

  revalidatePath('/goals')
  revalidatePath('/dashboard')
  return { success: true, data: data as Task }
}

export async function updateTask(taskId: string, formData: FormData): Promise<ActionResult<Task>> {
  const { supabase, user } = await getAuthAndGroup()

  if (!user) return { success: false, error: 'Not authenticated' }

  // Verify ownership
  const { data: existing } = await supabase
    .from('tasks')
    .select('user_id, group_id')
    .eq('id', taskId)
    .single()

  if (!existing || existing.user_id !== user.id) {
    return { success: false, error: 'Not authorized to modify this task' }
  }

  const raw = {
    title: formData.get('title') as string,
    description: formData.get('description') as string || undefined,
    subject: formData.get('subject') as string || undefined,
    priority: formData.get('priority') as 'low' | 'medium' | 'high' || 'medium',
    estimated_minutes: formData.get('estimated_minutes') ? Number(formData.get('estimated_minutes')) : undefined,
    target_date: formData.get('target_date') as string || undefined,
  }

  const result = taskSchema.safeParse(raw)
  if (!result.success) {
    return { success: false, error: getZodErrorMessage(result.error) }
  }

  const { data, error } = await supabase
    .from('tasks')
    .update({ ...result.data, updated_at: new Date().toISOString() })
    .eq('id', taskId)
    .select()
    .single()

  if (error) return { success: false, error: error.message }

  // Log event
  await supabase.from('study_events').insert({
    group_id: existing.group_id,
    user_id: user.id,
    event_type: 'task_updated',
    metadata: { task_id: taskId },
  })

  revalidatePath('/goals')
  return { success: true, data: data as Task }
}

export async function deleteTask(taskId: string): Promise<ActionResult> {
  const { supabase, user } = await getAuthAndGroup()

  if (!user) return { success: false, error: 'Not authenticated' }

  // Verify ownership
  const { data: existing } = await supabase
    .from('tasks')
    .select('user_id')
    .eq('id', taskId)
    .single()

  if (!existing || existing.user_id !== user.id) {
    return { success: false, error: 'Not authorized to delete this task' }
  }

  const { error } = await supabase.from('tasks').delete().eq('id', taskId)

  if (error) return { success: false, error: error.message }

  revalidatePath('/goals')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function toggleTaskCompletion(taskId: string, isCompleted: boolean): Promise<ActionResult> {
  const { supabase, user } = await getAuthAndGroup()

  if (!user) return { success: false, error: 'Not authenticated' }

  const { data, error } = await supabase.rpc('toggle_task_completion', {
    p_task_id: taskId,
    p_is_completed: isCompleted,
  })

  if (error) return { success: false, error: error.message }

  const response = data as { error?: string; success?: boolean }
  if (response?.error) return { success: false, error: response.error }

  revalidatePath('/goals')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function getDailyTasks(date?: string) {
  const { supabase, user, groupId } = await getAuthAndGroup()

  if (!user || !groupId) return []

  const targetDate = date || new Date().toISOString().split('T')[0]

  const { data: rawTasks } = await supabase
    .from('tasks')
    .select('*')
    .eq('group_id', groupId)
    .or(`target_date.eq.${targetDate},and(target_date.is.null,created_at.gte.${targetDate}T00:00:00Z,created_at.lt.${targetDate}T23:59:59Z)`)
    .order('created_at', { ascending: true })

  if (!rawTasks || rawTasks.length === 0) return []

  const userIds = Array.from(new Set(rawTasks.map(t => t.user_id)))
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .in('id', userIds)

  const profileMap = new Map((profiles || []).map(p => [p.id, p]))

  return rawTasks.map(t => ({
    ...t,
    profiles: profileMap.get(t.user_id) || { full_name: 'Member', avatar_url: null }
  }))
}

export async function getTasksByDate(date: string) {
  const { supabase, user, groupId } = await getAuthAndGroup()

  if (!user || !groupId) return []

  const { data: rawTasks } = await supabase
    .from('tasks')
    .select('*')
    .eq('group_id', groupId)
    .or(`target_date.eq.${date},and(target_date.is.null,created_at.gte.${date}T00:00:00Z,created_at.lt.${date}T23:59:59Z)`)
    .order('user_id', { ascending: true })
    .order('created_at', { ascending: true })

  if (!rawTasks || rawTasks.length === 0) return []

  const userIds = Array.from(new Set(rawTasks.map(t => t.user_id)))
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .in('id', userIds)

  const profileMap = new Map((profiles || []).map(p => [p.id, p]))

  return rawTasks.map(t => ({
    ...t,
    profiles: profileMap.get(t.user_id) || { full_name: 'Member', avatar_url: null }
  }))
}

export async function getAllTasks() {
  const { supabase, user, groupId } = await getAuthAndGroup()

  if (!user || !groupId) return []

  const { data: rawTasks } = await supabase
    .from('tasks')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: false })

  if (!rawTasks || rawTasks.length === 0) return []

  const userIds = Array.from(new Set(rawTasks.map(t => t.user_id)))
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .in('id', userIds)

  const profileMap = new Map((profiles || []).map(p => [p.id, p]))

  return rawTasks.map(t => ({
    ...t,
    profiles: profileMap.get(t.user_id) || { full_name: 'Member', avatar_url: null }
  }))
}
