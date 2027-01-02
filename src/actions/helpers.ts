// No 'use server' here: with it, these helpers would become Server Actions
// that the browser can call.

import type { User } from '@supabase/supabase-js'
import type { ZodError } from 'zod'
import { createClient } from '@/lib/supabase/server'

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>

type AuthAndGroup =
  | { supabase: SupabaseServerClient; user: null; groupId: null }
  | { supabase: SupabaseServerClient; user: User; groupId: string | null }

/** Returns the signed-in user and the id of their study group, or null for what is missing. */
export async function getAuthAndGroup(): Promise<AuthAndGroup> {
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

/** Returns the first validation message of a failed Zod parse. */
export function getZodErrorMessage(error: ZodError): string {
  return error.issues[0]?.message || 'Invalid input data'
}
