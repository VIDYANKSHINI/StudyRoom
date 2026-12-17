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
        <h1 className="text-2xl font-black tracking-tight text-zinc-900">Your Profile</h1>
        <p className="text-xs font-semibold text-zinc-600 mt-0.5">
          Manage your personal information and StudyRoom identity.
        </p>
      </div>

      <Card className="border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B] bg-white rounded-2xl">
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]">
              <AvatarFallback className="text-white text-lg font-black bg-purple-600">
                {getInitials(profile?.full_name || 'User')}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-lg font-black text-zinc-900">{profile?.full_name}</CardTitle>
              <CardDescription className="text-xs font-semibold text-zinc-600 flex items-center gap-1.5 mt-0.5">
                <Mail className="h-3.5 w-3.5 text-zinc-500" /> {user.email}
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
              <Label htmlFor="full_name" className="text-xs font-bold uppercase text-zinc-900">Full Name</Label>
              <Input
                id="full_name"
                name="full_name"
                defaultValue={profile?.full_name || ''}
                required
                className="border-2 border-zinc-900 rounded-xl font-medium"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="timezone" className="text-xs font-bold uppercase text-zinc-900">Timezone</Label>
              <Input
                id="timezone"
                name="timezone"
                defaultValue={profile?.timezone || 'Asia/Kolkata'}
                required
                className="border-2 border-zinc-900 rounded-xl font-medium"
              />
              <p className="text-[11px] font-medium text-zinc-500">
                Used to align study hour rollovers and daily activity logs.
              </p>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                className="paper-btn bg-purple-500 hover:bg-purple-600 text-white border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] font-black text-xs"
              >
                <Save className="mr-2 h-4 w-4" /> Save Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
