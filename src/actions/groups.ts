'use server'

import { createClient } from '@/lib/supabase/server'
import { createGroupSchema, joinGroupSchema } from '@/lib/validations'
import { generateInviteCode } from '@/lib/utils'
import { revalidatePath } from 'next/cache'
import type { ZodError } from 'zod'
import { ActionResult } from './auth'

function getZodErrorMessage(error: ZodError): string {
  return error.issues[0]?.message || 'Invalid input data'
}

type SupabaseClientType = Awaited<ReturnType<typeof createClient>>

/**
 * Safely removes a user from their current circle, ending active sessions,
 * transferring ownership to the oldest remaining member if needed, and logging the event.
 */
async function safelyLeaveCurrentCircle(supabase: SupabaseClientType, userId: string) {
  const { data: member } = await supabase
    .from('group_members')
    .select('group_id, role')
    .eq('user_id', userId)
    .maybeSingle()

  if (!member) return

  const oldGroupId = member.group_id

  // 1. End any active study sessions for this user in old circle
  await supabase
    .from('study_sessions')
    .update({ status: 'ended', ended_at: new Date().toISOString() })
    .eq('group_id', oldGroupId)
    .eq('user_id', userId)
    .in('status', ['active', 'paused'])

  // 2. Fetch other members of old circle
  const { data: otherMembers } = await supabase
    .from('group_members')
    .select('user_id, role, joined_at')
    .eq('group_id', oldGroupId)
    .neq('user_id', userId)
    .order('joined_at', { ascending: true })

  // 3. Delete user from old circle
  await supabase
    .from('group_members')
    .delete()
    .eq('group_id', oldGroupId)
    .eq('user_id', userId)

  // 4. Transfer ownership if leaving user was owner and other members exist
  if (member.role === 'owner' && otherMembers && otherMembers.length > 0) {
    const nextOwner = otherMembers[0]
    await supabase
      .from('group_members')
      .update({ role: 'owner' })
      .eq('group_id', oldGroupId)
      .eq('user_id', nextOwner.user_id)

    await supabase
      .from('groups')
      .update({ created_by: nextOwner.user_id })
      .eq('id', oldGroupId)
  }

  // 5. Log departure event
  await supabase.from('study_events').insert({
    group_id: oldGroupId,
    user_id: userId,
    event_type: 'member_left',
    metadata: { action: 'switched_circle' },
  })
}

export async function getCurrentUserCircle(): Promise<{ id: string; name: string; invite_code: string } | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: member } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!member) return null

  const { data: group } = await supabase
    .from('groups')
    .select('id, name, invite_code')
    .eq('id', member.group_id)
    .maybeSingle()

  return group || null
}

export async function createGroup(formData: FormData): Promise<ActionResult<{ group_id: string; invite_code: string }>> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { success: false, error: 'Not authenticated' }

  const raw = { name: formData.get('name') as string }
  const result = createGroupSchema.safeParse(raw)
  if (!result.success) {
    return { success: false, error: getZodErrorMessage(result.error) }
  }

  const invite_code = generateInviteCode()

  // Safely leave existing circle if user is already in one
  await safelyLeaveCurrentCircle(supabase, user.id)

  // 1. Try atomic RPC
  const { data, error } = await supabase.rpc('create_group_with_member', {
    p_name: result.data.name,
    p_invite_code: invite_code,
  })

  const response = data as { error?: string; success?: boolean; group_id?: string; invite_code?: string }

  if (!error && response?.success && response?.group_id) {
    revalidatePath('/dashboard')
    revalidatePath('/study-room')
    revalidatePath('/study-circle')
    revalidatePath('/goals')
    revalidatePath('/settings')
    return {
      success: true,
      data: {
        group_id: response.group_id,
        invite_code: response.invite_code || invite_code,
      },
    }
  }

  // 2. Direct creation fallback (avoids .select() to prevent premature RLS check before member insertion)
  const newGroupId = crypto.randomUUID()
  const { error: groupInsertErr } = await supabase
    .from('groups')
    .insert({
      id: newGroupId,
      name: result.data.name,
      invite_code,
      created_by: user.id,
      max_members: 100,
    })

  if (groupInsertErr) {
    return { success: false, error: groupInsertErr.message }
  }

  const { error: memberInsertErr } = await supabase.from('group_members').insert({
    group_id: newGroupId,
    user_id: user.id,
    role: 'owner',
  })

  if (memberInsertErr) {
    return { success: false, error: memberInsertErr.message }
  }

  await supabase.from('study_events').insert({
    group_id: newGroupId,
    user_id: user.id,
    event_type: 'member_joined',
    metadata: { action: 'created_group' },
  })

  revalidatePath('/dashboard')
  revalidatePath('/study-room')
  revalidatePath('/study-circle')
  revalidatePath('/goals')
  revalidatePath('/settings')
  return {
    success: true,
    data: {
      group_id: newGroupId,
      invite_code,
    },
  }
}

export async function joinGroup(formData: FormData): Promise<ActionResult<{ group_id: string }>> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { success: false, error: 'Not authenticated' }

  const raw = { invite_code: (formData.get('invite_code') as string)?.toUpperCase().trim() }
  const result = joinGroupSchema.safeParse(raw)
  if (!result.success) {
    return { success: false, error: getZodErrorMessage(result.error) }
  }

  const inviteCode = result.data.invite_code

  // Check if user is currently in a circle
  const { data: currentMember } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (currentMember) {
    // Check if the invite code is for their existing circle
    const { data: currentGroup } = await supabase
      .from('groups')
      .select('invite_code')
      .eq('id', currentMember.group_id)
      .maybeSingle()

    if (currentGroup && currentGroup.invite_code === inviteCode) {
      return { success: false, error: 'You are already a member of this study circle!' }
    }

    // Safely leave old circle to switch to the new one
    await safelyLeaveCurrentCircle(supabase, user.id)
  }

  // 1. Try atomic RPC first (runs with SECURITY DEFINER to bypass RLS)
  const { data, error } = await supabase.rpc('join_group_with_code', {
    p_invite_code: inviteCode,
  })

  const response = data as { error?: string; success?: boolean; group_id?: string }

  if (!error && response?.success && response?.group_id) {
    revalidatePath('/dashboard')
    revalidatePath('/study-room')
    revalidatePath('/study-circle')
    revalidatePath('/goals')
    revalidatePath('/settings')
    return { success: true, data: { group_id: response.group_id } }
  }

  // If RPC returned a specific error (like invalid code or circle full)
  if (response?.error && !response.error.toLowerCase().includes('already in a group')) {
    return { success: false, error: response.error }
  }

  // 2. Direct Join Fallback: Query target group (if RLS allows) and insert member
  const { data: targetGroup, error: groupErr } = await supabase
    .from('groups')
    .select('id, name')
    .eq('invite_code', inviteCode)
    .maybeSingle()

  if (groupErr || !targetGroup) {
    return { success: false, error: response?.error || error?.message || 'Invalid invitation code. No circle found with this code.' }
  }

  const { error: insertErr } = await supabase
    .from('group_members')
    .insert({
      group_id: targetGroup.id,
      user_id: user.id,
      role: 'member',
    })

  if (insertErr) {
    return { success: false, error: insertErr.message }
  }

  // Log join event
  await supabase.from('study_events').insert({
    group_id: targetGroup.id,
    user_id: user.id,
    event_type: 'member_joined',
    metadata: { action: 'joined_group' },
  })

  revalidatePath('/dashboard')
  revalidatePath('/study-room')
  revalidatePath('/study-circle')
  revalidatePath('/goals')
  revalidatePath('/settings')
  return { success: true, data: { group_id: targetGroup.id } }
}

export async function getMyGroup() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  const { data: member } = await supabase
    .from('group_members')
    .select('group_id, role')
    .eq('user_id', user.id)
    .single()

  if (!member) return null

  const { data: group } = await supabase
    .from('groups')
    .select('*')
    .eq('id', member.group_id)
    .single()

  return group
}

export async function getGroupMembers(groupId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return []

  // Verify user is in this group
  const { data: myMember } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', user.id)
    .eq('group_id', groupId)
    .single()

  if (!myMember) return []

  const { data: rawMembers } = await supabase
    .from('group_members')
    .select('id, group_id, user_id, role, joined_at')
    .eq('group_id', groupId)

  if (!rawMembers || rawMembers.length === 0) return []

  const memberIds = rawMembers.map((m) => m.user_id)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, timezone')
    .in('id', memberIds)

  const profileMap = new Map((profiles || []).map((p) => [p.id, p]))

  return rawMembers.map((m) => ({
    ...m,
    profiles: profileMap.get(m.user_id) || {
      id: m.user_id,
      full_name: 'Member',
      avatar_url: null,
      timezone: 'Asia/Kolkata',
    },
  }))
}

export async function getDashboardData() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  // Get user's group
  const { data: member } = await supabase
    .from('group_members')
    .select('group_id, role')
    .eq('user_id', user.id)
    .single()

  if (!member) return null

  const groupId = member.group_id
  const today = new Date().toISOString().split('T')[0]

  // Get group details
  const [groupRes, rawMembersRes, tasksRes, sessionsRes, rawEventsRes] = await Promise.all([
    supabase.from('groups').select('*').eq('id', groupId).single(),
    supabase
      .from('group_members')
      .select('id, group_id, user_id, role, joined_at')
      .eq('group_id', groupId),
    supabase
      .from('tasks')
      .select('*')
      .eq('group_id', groupId)
      .or(`target_date.eq.${today},target_date.is.null`)
      .order('created_at', { ascending: false }),
    supabase
      .from('study_sessions')
      .select('*')
      .eq('group_id', groupId)
      .gte('started_at', `${today}T00:00:00Z`),
    supabase
      .from('study_events')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  // Fetch profiles for members
  const memberUserIds = (rawMembersRes.data || []).map((m: { user_id: string }) => m.user_id)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, timezone')
    .in('id', memberUserIds.length > 0 ? memberUserIds : [user.id])

  const profileMap = new Map(
    (profiles || []).map((p: { id: string; full_name: string; avatar_url: string | null; timezone: string }) => [p.id, p])
  )

  const members = (rawMembersRes.data || []).map((m: { user_id: string; [key: string]: unknown }) => ({
    ...m,
    profiles: profileMap.get(m.user_id) || {
      id: m.user_id,
      full_name: 'Member',
      avatar_url: null,
      timezone: 'Asia/Kolkata',
    },
  }))

  const events = (rawEventsRes.data || []).map((e: { user_id: string; [key: string]: unknown }) => ({
    ...e,
    profiles: profileMap.get(e.user_id) || {
      id: e.user_id,
      full_name: 'Member',
      avatar_url: null,
    },
  }))

  return {
    group: groupRes.data,
    members,
    tasks: tasksRes.data || [],
    sessions: sessionsRes.data || [],
    events,
    currentUserId: user.id,
  }
}

export async function removeMember(targetUserId: string): Promise<ActionResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { success: false, error: 'Not authenticated' }
  if (user.id === targetUserId) {
    return { success: false, error: 'You cannot remove yourself from your own circle' }
  }

  // Verify caller is circle owner
  const { data: myMember } = await supabase
    .from('group_members')
    .select('group_id, role')
    .eq('user_id', user.id)
    .single()

  if (!myMember || myMember.role !== 'owner') {
    return { success: false, error: 'Only the circle creator (admin) can remove members' }
  }

  const groupId = myMember.group_id

  // 1. Try atomic RPC first
  const { data: rpcData, error: rpcError } = await supabase.rpc('remove_group_member', {
    p_target_user_id: targetUserId,
  })

  if (!rpcError && rpcData) {
    const res = rpcData as { error?: string; success?: boolean }
    if (res.error) return { success: false, error: res.error }
  } else {
    // 2. Direct delete fallback
    const { error: delError } = await supabase
      .from('group_members')
      .delete()
      .eq('group_id', groupId)
      .eq('user_id', targetUserId)

    if (delError) {
      return { success: false, error: delError.message }
    }

    // End any active study sessions for removed user
    await supabase
      .from('study_sessions')
      .update({ status: 'ended', ended_at: new Date().toISOString() })
      .eq('group_id', groupId)
      .eq('user_id', targetUserId)
      .in('status', ['active', 'paused'])

    // Log removal event
    await supabase.from('study_events').insert({
      group_id: groupId,
      user_id: user.id,
      event_type: 'member_left',
      metadata: { action: 'removed_by_admin', removed_user_id: targetUserId },
    })
  }

  revalidatePath('/dashboard')
  revalidatePath('/study-room')
  revalidatePath('/study-circle')
  revalidatePath('/goals')
  return { success: true }
}

export async function leaveCircle(): Promise<ActionResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { success: false, error: 'Not authenticated' }

  // Check user membership
  const { data: member } = await supabase
    .from('group_members')
    .select('group_id, role')
    .eq('user_id', user.id)
    .single()

  if (!member) {
    return { success: false, error: 'You are not in any circle' }
  }

  const groupId = member.group_id

  // 1. End any active study sessions for this user in this circle
  await supabase
    .from('study_sessions')
    .update({ status: 'ended', ended_at: new Date().toISOString() })
    .eq('group_id', groupId)
    .eq('user_id', user.id)
    .in('status', ['active', 'paused'])

  // 2. Fetch other members
  const { data: otherMembers } = await supabase
    .from('group_members')
    .select('user_id, role, joined_at')
    .eq('group_id', groupId)
    .neq('user_id', user.id)
    .order('joined_at', { ascending: true })

  // 3. Delete from group_members
  const { error: delErr } = await supabase
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', user.id)

  if (delErr) {
    return { success: false, error: delErr.message }
  }

  // 4. If leaving user was owner and other members exist, transfer ownership to oldest member
  if (member.role === 'owner' && otherMembers && otherMembers.length > 0) {
    const nextOwner = otherMembers[0]
    await supabase
      .from('group_members')
      .update({ role: 'owner' })
      .eq('group_id', groupId)
      .eq('user_id', nextOwner.user_id)

    await supabase
      .from('groups')
      .update({ created_by: nextOwner.user_id })
      .eq('id', groupId)
  }

  // 5. Log departure event
  await supabase.from('study_events').insert({
    group_id: groupId,
    user_id: user.id,
    event_type: 'member_left',
    metadata: { action: 'left_circle' },
  })

  revalidatePath('/dashboard')
  revalidatePath('/study-room')
  revalidatePath('/study-circle')
  revalidatePath('/goals')
  revalidatePath('/settings')
  return { success: true }
}
