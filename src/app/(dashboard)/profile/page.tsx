import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { updateProfile } from '@/actions/auth'
import { getInitials, formatDate } from '@/lib/utils'
import { User, Mail, Globe, Calendar, Save } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Your Profile</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Manage your personal information and study identity.
        </p>
      </div>

      <Card className="border-border">
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback
                className="text-white text-lg font-bold"
                style={{ background: 'linear-gradient(135deg, #7766D8, #A99BFA)' }}
              >
                {getInitials(profile?.full_name || 'User')}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-lg">{profile?.full_name}</CardTitle>
              <CardDescription className="text-xs flex items-center gap-1.5 mt-0.5">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" /> {user.email}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form
            action={async (formData: FormData) => {
              'use server'
              await updateProfile(formData)
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="full_name">Full Name</Label>
              <Input
                id="full_name"
                name="full_name"
                defaultValue={profile?.full_name || ''}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="timezone">Timezone</Label>
              <Input
                id="timezone"
                name="timezone"
                defaultValue={profile?.timezone || 'Asia/Kolkata'}
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Used to align study hour rollovers and daily activity logs.
              </p>
            </div>

            <div className="pt-2">
              <Button type="submit" className="text-white" style={{ backgroundColor: '#7766D8' }}>
                <Save className="mr-2 h-4 w-4" /> Save Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
