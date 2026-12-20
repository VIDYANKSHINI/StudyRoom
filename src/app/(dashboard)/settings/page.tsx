import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { logout } from '@/actions/auth'
import { Users, Shield, LogOut } from 'lucide-react'
import { LeaveCircleButton } from '@/components/shared/leave-circle-button'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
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

  const { data: group } = await supabase
    .from('groups')
    .select('*')
    .eq('id', member.group_id)
    .single()

  const { data: rawMembers } = await supabase
    .from('group_members')
    .select('user_id, role')
    .eq('group_id', member.group_id)

  const memberUserIds = (rawMembers || []).map((m: { user_id: string }) => m.user_id)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, timezone')
    .in('id', memberUserIds.length > 0 ? memberUserIds : [user.id])

  const profileMap = new Map<string, { id: string; full_name: string; timezone: string }>(
    (profiles || []).map((p: { id: string; full_name: string; timezone: string }) => [p.id, p])
  )
  const members = (
    (rawMembers as { user_id: string; role: string }[] | null) || []
  ).map((m) => ({
    ...m,
    profiles: profileMap.get(m.user_id) || { full_name: 'Member', timezone: 'UTC' },
  }))

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-zinc-900">Group Settings</h1>
        <p className="text-xs font-semibold text-zinc-600 mt-0.5">
          Manage your study group configuration, roster, and membership.
        </p>
      </div>

      {/* Group Info */}
      <Card className="border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B] bg-white rounded-2xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Users className="h-4 w-4 text-purple-600" />
              {group?.name}
            </CardTitle>
            <Badge variant="outline" className="text-xs font-bold border-2 border-zinc-900 bg-purple-100 text-purple-900 shadow-[2px_2px_0px_#18181B]">
              {members?.length || 0} {members?.length === 1 ? 'Friend' : 'Friends'}
            </Badge>
          </div>
          <CardDescription className="text-xs font-semibold text-zinc-600">
            Realtime study group with live sync and accountability
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-yellow-50 p-4 rounded-xl border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] flex items-center justify-between">
            <div>
              <p className="text-[11px] text-zinc-600 uppercase font-black tracking-wider">
                Group Invitation Code
              </p>
              <p className="text-2xl font-mono font-black text-purple-600 mt-0.5">
                {group?.invite_code}
              </p>
            </div>
            <p className="text-xs font-semibold text-zinc-600 max-w-[200px] text-right">
              Share with your group of friends so they can join
            </p>
          </div>

          <div>
            <h4 className="text-xs font-black text-zinc-600 uppercase tracking-wider mb-2">
              Current Members
            </h4>
            <div className="space-y-2">
              {members?.map((m) => (
                <div
                  key={m.user_id}
                  className="flex items-center justify-between p-3 rounded-xl border-2 border-zinc-900 bg-zinc-50 shadow-[2px_2px_0px_#18181B] text-xs font-bold"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-black text-zinc-900">{m.profiles?.full_name}</span>
                    {m.user_id === user.id && (
                      <span className="text-[10px] text-purple-600 font-black">(You)</span>
                    )}
                  </div>
                  <Badge variant="secondary" className="capitalize text-[10px] font-bold border border-zinc-900">
                    {m.role}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Group Membership Actions (Leave Group) */}
      <Card className="border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B] bg-amber-50/50 rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base font-black flex items-center gap-2 text-amber-950">
            <Users className="h-4 w-4 text-amber-600" /> Group Membership
          </CardTitle>
          <CardDescription className="text-xs font-semibold text-zinc-600">
            Want to join another group of friends or create a fresh one? You can leave this study group anytime.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LeaveCircleButton />
        </CardContent>
      </Card>

      {/* Account / Session */}
      <Card className="border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B] bg-white rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base font-black flex items-center gap-2 text-zinc-900">
            <Shield className="h-4 w-4 text-emerald-600" /> Account Actions
          </CardTitle>
          <CardDescription className="text-xs font-semibold text-zinc-600">
            Signed in as <strong className="text-zinc-900">{user.email}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={logout}>
            <Button
              variant="outline"
              type="submit"
              className="paper-btn border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] text-rose-600 hover:text-rose-700 font-bold text-xs"
            >
              <LogOut className="mr-2 h-4 w-4" /> Sign Out of StudyRoom
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

