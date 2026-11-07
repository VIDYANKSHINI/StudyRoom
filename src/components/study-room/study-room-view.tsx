'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Group, StudySession, StudyEventWithProfile } from '@/types/database.types'
import { StudyTimer } from '@/components/study-room/study-timer'
import { MemberCard } from '@/components/shared/member-card'
import { ActivityFeed } from '@/components/shared/activity-feed'
import { updateMeetLink } from '@/actions/meet'
import { MemberData } from '@/components/dashboard/dashboard-view'
import { formatDuration } from '@/lib/utils'
import { useGroupRealtime } from '@/hooks/use-realtime'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Video, ExternalLink, Copy, Check, Edit3, Loader2, Users } from 'lucide-react'
import { toast } from 'sonner'

interface StudyRoomViewProps {
  group: Group
  members: MemberData[]
  activeSession: StudySession | null
  currentUserId: string
  todayStudySeconds: number
  events: StudyEventWithProfile[]
}

export function StudyRoomView({
  group,
  members,
  activeSession,
  currentUserId,
  todayStudySeconds,
  events,
}: StudyRoomViewProps) {
  const router = useRouter()
  const [isMeetModalOpen, setIsMeetModalOpen] = useState(false)
  const [meetUrlInput, setMeetUrlInput] = useState(group.meet_url || '')
  const [isUpdatingMeet, setIsUpdatingMeet] = useState(false)
  const [hasCopiedMeet, setHasCopiedMeet] = useState(false)

  useGroupRealtime(group.id, {
    onSessionChange: () => router.refresh(),
    onGroupChange: () => router.refresh(),
    onEventChange: () => router.refresh(),
  })

  const handleCopyMeet = async () => {
    if (!group.meet_url) return
    await navigator.clipboard.writeText(group.meet_url)
    setHasCopiedMeet(true)
    toast.success('Google Meet link copied!')
    setTimeout(() => setHasCopiedMeet(false), 2000)
  }

  const handleSaveMeet = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsUpdatingMeet(true)
    try {
      const formData = new FormData()
      formData.append('meet_url', meetUrlInput.trim())
      const res = await updateMeetLink(formData)
      if (res.success) {
        toast.success('Google Meet link updated for your study circle!')
        setIsMeetModalOpen(false)
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to update Google Meet link')
      }
    } finally {
      setIsUpdatingMeet(false)
    }
  }

  const totalGroupStudySeconds = members.reduce((acc, m) => acc + m.todaySeconds, 0)
  const currentUserMember = members.find((m) => m.user_id === currentUserId)
  const otherMembers = members.filter((m) => m.user_id !== currentUserId)
  const memberSlots: (MemberData | null)[] = [
    currentUserMember || null,
    otherMembers[0] || null,
    otherMembers[1] || null,
  ]

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Google Meet Room Integration Header Card */}
      <div className="paper-box p-6 bg-white border-2 border-zinc-900 shadow-[5px_5px_0px_#18181B] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-emerald-300 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center text-zinc-900 flex-shrink-0">
            <Video className="h-6 w-6 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black text-zinc-900">{group.name} Study Room</h2>
              <span className="paper-badge bg-emerald-200 text-zinc-900 text-[10px]">
                LIVE ROOM
              </span>
            </div>
            <p className="text-xs font-semibold text-zinc-600 mt-1">
              {group.meet_url
                ? 'Join your circle on Google Meet while individual timers track your logged duration.'
                : 'No Google Meet link configured yet. Set up your shared room link below.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {group.meet_url ? (
            <>
              <button
                onClick={handleCopyMeet}
                className="paper-btn px-4 py-2.5 bg-white hover:bg-zinc-100 text-zinc-900 text-xs font-black flex items-center gap-1.5 flex-1 md:flex-initial justify-center"
              >
                {hasCopiedMeet ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" /> Copy Meet URL
                  </>
                )}
              </button>
              <a
                href={group.meet_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 md:flex-initial"
              >
                <button className="paper-btn w-full px-5 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-zinc-900 text-xs font-black flex items-center justify-center gap-2">
                  <ExternalLink className="h-4 w-4" /> Join Video Call
                </button>
              </a>
              <button
                onClick={() => {
                  setMeetUrlInput(group.meet_url || '')
                  setIsMeetModalOpen(true)
                }}
                className="p-2.5 rounded-xl border-2 border-zinc-900 bg-white hover:bg-zinc-100 text-zinc-700 shadow-[2px_2px_0px_#18181B]"
              >
                <Edit3 className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button
              onClick={() => setIsMeetModalOpen(true)}
              className="paper-btn px-5 py-2.5 bg-purple-500 hover:bg-purple-600 text-white text-xs font-black flex items-center justify-center gap-2 w-full md:w-auto"
            >
              <Video className="h-4 w-4" /> Add Google Meet Link
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: My Study Timer + 3 Member Statuses */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div>
            <h3 className="text-xl font-black text-zinc-900">Personal Study Timer</h3>
            <p className="text-xs font-semibold text-zinc-600 mt-0.5">
              Source of truth is PostgreSQL database time. Refreshing will never lose your progress.
            </p>
          </div>

          <StudyTimer
            initialSession={activeSession}
            todayTotalSeconds={todayStudySeconds}
            onSessionStateChange={() => router.refresh()}
          />

          {/* Group Overview in Study Room */}
          <div className="pt-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black text-zinc-900">Circle Live Presence</h3>
              <span className="paper-badge bg-emerald-200 text-xs font-black font-mono">
                Group Total Today: {formatDuration(totalGroupStudySeconds)}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {memberSlots.map((m, index) => {
                if (!m) {
                  return (
                    <div
                      key={`empty-sr-${index}`}
                      className="paper-box p-5 bg-[#F8F8F5] border-dashed border-2 border-zinc-400 flex flex-col items-center justify-center text-center text-zinc-500 min-h-[190px]"
                    >
                      <Users className="h-6 w-6 text-zinc-400 mb-2" />
                      <p className="text-xs font-black text-zinc-700">Open Seat</p>
                      <p className="text-[10px] font-semibold text-zinc-500 mt-1">
                        Waiting for friend {index + 1}
                      </p>
                    </div>
                  )
                }

                return (
                  <MemberCard
                    key={m.user_id}
                    fullName={m.profiles.full_name}
                    avatarUrl={m.profiles.avatar_url}
                    studyStatus={m.studyStatus}
                    todaySeconds={m.todaySeconds}
                    completedTasks={m.completedTasks}
                    totalTasks={m.totalTasks}
                    lastActivity={m.lastActivity}
                    isCurrentUser={m.user_id === currentUserId}
                  />
                )
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Live Activity */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-zinc-900">Study Room Log</h3>
            <span className="paper-badge bg-yellow-200 text-[10px]">Realtime</span>
          </div>
          <ActivityFeed events={events} maxItems={15} />
        </div>
      </div>

      {/* Edit Google Meet Dialog */}
      <Dialog open={isMeetModalOpen} onOpenChange={setIsMeetModalOpen}>
        <DialogContent className="sm:max-w-[480px] paper-box p-6 bg-white border-2 border-zinc-900 shadow-[6px_6px_0px_#18181B]">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-zinc-900">
              Configure Google Meet URL
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-zinc-600">
              Paste the shared Google Meet link for your study circle (e.g.
              https://meet.google.com/abc-defg-hij). All 3 friends can open it anytime.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveMeet} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Input
                placeholder="https://meet.google.com/xxx-yyyy-zzz"
                value={meetUrlInput}
                onChange={(e) => setMeetUrlInput(e.target.value)}
                required
                className="border-2 border-zinc-900 rounded-xl font-medium"
              />
              <p className="text-[11px] font-bold text-zinc-500">
                Must be an active HTTPS Google Meet link.
              </p>
            </div>

            <DialogFooter className="pt-2 gap-2">
              <button
                type="button"
                onClick={() => setIsMeetModalOpen(false)}
                disabled={isUpdatingMeet}
                className="paper-btn px-4 py-2 bg-white hover:bg-zinc-100 text-zinc-900 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUpdatingMeet}
                className="paper-btn px-5 py-2 bg-emerald-400 hover:bg-emerald-300 text-zinc-900 text-xs font-black flex items-center gap-1.5"
              >
                {isUpdatingMeet ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : (
                  'Save Meet Link'
                )}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
