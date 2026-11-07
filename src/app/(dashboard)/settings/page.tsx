import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { logout } from '@/actions/auth'
import { Users, Copy, Key, Shield, LogOut } from 'lucide-react'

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

  const { data: members } = await supabase
    .from('group_members')
    .select('user_id, role, profiles(full_name, timezone)')
    .eq('group_id', member.group_id)

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Circle Settings</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Manage your study circle configuration and member roster.
        </p>
      </div>

      {/* Circle Info */}
      <Card className="border-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Users className="h-4 w-4 text-[#7766D8]" />
              {group?.name}
            </CardTitle>
            <Badge variant="outline" className="text-xs">
              {members?.length || 0}/3 Members
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Private 3-member limit enforced by backend schema
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-muted p-4 rounded-xl border border-border flex items-center justify-between">
            <div>
              <p className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">
                Circle Invitation Code
              </p>
              <p className="text-2xl font-mono font-bold text-[#7766D8] mt-0.5">
                {group?.invite_code}
              </p>
            </div>
            <p className="text-xs text-muted-foreground max-w-[200px] text-right">
              Share with your 2 study partners so they can join
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Current Members
            </h4>
            <div className="space-y-2">
              {members?.map((m: any) => (
                <div
                  key={m.user_id}
                  className="flex items-center justify-between p-3 rounded-xl border border-border bg-card text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{m.profiles?.full_name}</span>
                    {m.user_id === user.id && (
                      <span className="text-[10px] text-[#7766D8] font-bold">(You)</span>
                    )}
                  </div>
                  <Badge variant="secondary" className="capitalize text-[10px]">
                    {m.role}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account / Session */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#299D75]" /> Account Actions
          </CardTitle>
          <CardDescription className="text-xs">
            Signed in as <strong className="text-foreground">{user.email}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={logout}>
            <Button variant="outline" type="submit" className="text-destructive hover:text-destructive">
              <LogOut className="mr-2 h-4 w-4" /> Sign Out of ThreeFold
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

