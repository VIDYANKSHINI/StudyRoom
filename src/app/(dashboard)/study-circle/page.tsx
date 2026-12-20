import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getTodayDate, formatDuration, getInitials, formatDate } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent } from '@/components/ui/card'
import { RemoveMemberButton } from '@/components/shared/remove-member-button'
import { LeaveCircleButton } from '@/components/shared/leave-circle-button'
import { Clock, CheckSquare, Calendar, Globe, Shield, Users } from 'lucide-react'
import type { Profile, StudySession, Task } from '@/types/database.types'

export const dynamic = 'force-dynamic'

export default async function StudyCirclePage() {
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

  // Fetch group members safely
  const { data: rawMembers } = await supabase
    .from('group_members')
    .select('id, user_id, role, joined_at')
    .eq('group_id', groupId)

  const memberUserIds = (rawMembers || []).map((m: { user_id: string }) => m.user_id)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, timezone, created_at')
    .in('id', memberUserIds.length > 0 ? memberUserIds : [user.id])

  const profileMap = new Map<
    string,
    Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'timezone' | 'created_at'>
  >(
    (profiles || []).map(
      (p: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'timezone' | 'created_at'>) => [p.id, p]
    )
  )

  const members = (
    (rawMembers as { id: string; user_id: string; role: string; joined_at: string }[] | null) || []
  ).map((m) => ({
    ...m,
    profiles: profileMap.get(m.user_id) || {
      id: m.user_id,
      full_name: 'Member',
      avatar_url: null,
      timezone: 'Asia/Kolkata',
      created_at: m.joined_at,
    },
  }))

  // Fetch today's study sessions
  const { data: sessions } = await supabase
    .from('study_sessions')
    .select('*')
    .eq('group_id', groupId)
    .gte('started_at', `${today}T00:00:00Z`)

  // Fetch today's tasks
  const { data: tasks } = await supabase
    .from('tasks')
    .select('*')
    .eq('group_id', groupId)
    .or(`target_date.eq.${today},target_date.is.null`)

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Circle Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-6 rounded-2xl border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black tracking-tight text-zinc-900">{group.name}</h1>
            <Badge
              variant="outline"
              className="text-xs font-bold border-2 border-zinc-900 text-purple-900 bg-purple-100 shadow-[2px_2px_0px_#18181B]"
            >
              Study Group
            </Badge>
          </div>
          <p className="text-xs font-semibold text-zinc-600 mt-1">
            Shared accountability group for friends • Created on {formatDate(group.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-yellow-50 px-4 py-2 rounded-xl border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]">
            <p className="text-[10px] text-zinc-600 uppercase font-black tracking-wider">
              Invite Code
            </p>
            <p className="text-xl font-black font-mono tracking-widest text-purple-600">
              {group.invite_code}
            </p>
          </div>
          <LeaveCircleButton />
        </div>
      </div>

      {/* Member Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {(members || []).map((m) => {
          const userSessions = ((sessions as StudySession[] | null) || []).filter(
            (s) => s.user_id === m.user_id
          )
          const userTasks = ((tasks as Task[] | null) || []).filter((t) => t.user_id === m.user_id)
          const completedCount = userTasks.filter((t) => t.is_completed).length
          const isCurrentUser = m.user_id === user.id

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

          const progress = userTasks.length > 0 ? Math.round((completedCount / userTasks.length) * 100) : 0

          return (
            <Card
              key={m.id}
              className={`border-border overflow-hidden transition-all ${
                isCurrentUser ? 'ring-2 ring-[#7766D8]' : ''
              }`}
            >
              <div
                className="h-20 w-full"
                style={{
                  background: isCurrentUser
                    ? 'linear-gradient(135deg, #7766D8, #A99BFA)'
                    : 'linear-gradient(135deg, #299D75, #7766D8)',
                }}
              />
              <CardContent className="pt-0 -mt-10 pb-6 px-6 relative">
                <div className="flex justify-between items-end mb-4">
                  <Avatar className="h-16 w-16 border-4 border-card shadow-sm">
                    <AvatarFallback
                      className="text-white text-lg font-bold"
                      style={{ background: '#171A2B' }}
                    >
                      {getInitials(m.profiles?.full_name || 'Member')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {m.role === 'owner' && (
                      <Badge variant="secondary" className="text-[10px] gap-1">
                        <Shield className="h-3 w-3" /> Creator
                      </Badge>
                    )}
                    {isCurrentUser && (
                      <Badge
                        variant="outline"
                        className="text-[10px] border-[#7766D8] text-[#7766D8]"
                      >
                        You
                      </Badge>
                    )}
                    {member.role === 'owner' && !isCurrentUser && (
                      <RemoveMemberButton
                        memberUserId={m.user_id}
                        memberName={m.profiles?.full_name || 'Member'}
                      />
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-base">{m.profiles?.full_name}</h3>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <Globe className="h-3 w-3" />
                    <span>{m.profiles?.timezone || 'Asia/Kolkata'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <Calendar className="h-3 w-3" />
                    <span>Joined {formatDate(m.joined_at)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-5 py-3 border-y border-border">
                  <div>
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Today&apos;s Study
                    </span>
                    <p className="font-bold text-sm font-mono mt-0.5">
                      {formatDuration(totalSeconds)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <CheckSquare className="h-3 w-3" /> Tasks Done
                    </span>
                    <p className="font-bold text-sm font-mono mt-0.5">
                      {completedCount}/{userTasks.length}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Task Progress</span>
                    <span className="font-semibold text-foreground">{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-1.5" />
                </div>
              </CardContent>
            </Card>
          )
        })}

        {/* Dynamic invite slot for more friends */}
        <div className="rounded-2xl border-2 border-dashed border-border p-6 flex flex-col items-center justify-center text-center text-muted-foreground bg-card/30 min-h-[300px]">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <Users className="h-6 w-6 text-muted-foreground/60" />
          </div>
          <h4 className="font-semibold text-sm text-foreground">Invite Your Group of Friends</h4>
          <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
            Anyone with this invite code can join your StudyRoom group:
          </p>
          <div className="mt-3 px-3 py-1.5 bg-muted rounded-xl border border-border">
            <strong className="text-[#7766D8] font-mono text-base tracking-widest">{group.invite_code}</strong>
          </div>
        </div>
      </div>
    </div>
  )
}
