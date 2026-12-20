'use server'

import { createClient } from '@/lib/supabase/server'
import { meetUrlSchema } from '@/lib/validations'
import { revalidatePath } from 'next/cache'
import type { ZodError } from 'zod'
import { ActionResult } from './auth'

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

export async function getMeetLink() {
  const { supabase, user, groupId } = await getAuthAndGroup()
  if (!user || !groupId) return null

  const { data } = await supabase
    .from('groups')
    .select('meet_url, meet_url_updated_by, meet_url_updated_at')
    .eq('id', groupId)
    .single()

  return data
}

export async function updateMeetLink(formData: FormData): Promise<ActionResult> {
  const { supabase, user } = await getAuthAndGroup()
  if (!user) return { success: false, error: 'Not authenticated' }

  const raw = { meet_url: formData.get('meet_url') as string }
  const result = meetUrlSchema.safeParse(raw)

  if (!result.success) {
    return { success: false, error: getZodErrorMessage(result.error) }
  }

  const { data, error } = await supabase.rpc('update_meet_url', {
    p_meet_url: result.data.meet_url || '',
  })

  if (error) return { success: false, error: error.message }

  const response = data as { error?: string; success?: boolean }
  if (response?.error) return { success: false, error: response.error }

  revalidatePath('/study-room')
  return { success: true }
}
