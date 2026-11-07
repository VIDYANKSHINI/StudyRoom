'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Task, Group, StudyEventWithProfile } from '@/types/database.types'
import { MemberCard } from '@/components/shared/member-card'
import { TaskItem } from '@/components/shared/task-item'
import { ActivityFeed } from '@/components/shared/activity-feed'
import { TaskFormDialog } from '@/components/goals/task-form'
import { toggleTaskCompletion, deleteTask } from '@/actions/tasks'
import { useGroupRealtime } from '@/hooks/use-realtime'
import { formatDuration } from '@/lib/utils'
import { Plus, Video, Users, Sparkles, Clock, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'

export interface MemberData {
  id: string
  user_id: string
  role: string
  profiles: {
    id: string
    full_name: string
    avatar_url: string | null
    timezone: string
  }
  todaySeconds: number
  studyStatus: 'studying' | 'paused' | 'not_started' | 'completed'
  completedTasks: number
  totalTasks: number
  lastActivity?: string | null
}

interface DashboardViewProps {
  initialGroup: Group
  initialMembers: MemberData[]
  initialTasks: (Task & { profiles: { full_name: string; avatar_url: string | null } })[]
  initialEvents: StudyEventWithProfile[]
  currentUserId: string
  todayDate: string
}

export function DashboardView({
  initialGroup,
  initialMembers,
  initialTasks,
  initialEvents,
  currentUserId,
  todayDate,
}: DashboardViewProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [tasks, setTasks] = useState(initialTasks)
  const [members, setMembers] = useState(initialMembers)
  const [events, setEvents] = useState(initialEvents)
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  useEffect(() => {
    setTasks(initialTasks)
    setMembers(initialMembers)
    setEvents(initialEvents)
  }, [initialTasks, initialMembers, initialEvents])

  useGroupRealtime(initialGroup.id, {
    onTaskChange: () => startTransition(() => router.refresh()),
    onSessionChange: () => startTransition(() => router.refresh()),
    onEventChange: () => startTransition(() => router.refresh()),
    onGroupChange: () => startTransition(() => router.refresh()),
  })

  const handleToggleTask = async (taskId: string, currentCompleted: boolean) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              is_completed: !currentCompleted,
              completed_at: !currentCompleted ? new Date().toISOString() : null,
            }
          : t
      )
    )

    const res = await toggleTaskCompletion(taskId, !currentCompleted)
    if (res.success) {
      toast.success(!currentCompleted ? 'Task marked complete! 🎯' : 'Task marked pending')
      startTransition(() => router.refresh())
    } else {
      toast.error(res.error || 'Failed to update task')
      startTransition(() => router.refresh())
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    const res = await deleteTask(taskId)
    if (res.success) {
      toast.success('Task removed')
      setTasks((prev) => prev.filter((t) => t.id !== taskId))
      startTransition(() => router.refresh())
    } else {
      toast.error(res.error || 'Failed to delete task')
    }
  }

  const currentUserMember = members.find((m) => m.user_id === currentUserId)
  const otherMembers = members.filter((m) => m.user_id !== currentUserId)
  const totalGroupStudySeconds = members.reduce((acc, m) => acc + m.todaySeconds, 0)

  const memberSlots: (MemberData | null)[] = [
    currentUserMember || null,
    otherMembers[0] || null,
    otherMembers[1] || null,
  ]

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Paperfolio Top Banner */}
      <div className="paper-box p-6 bg-gradient-to-r from-purple-100 via-yellow-50 to-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="paper-badge bg-purple-300 text-purple-950 font-black">
              CIRCLE DASHBOARD
            </span>
            <span className="paper-badge bg-white text-zinc-800">
              {members.length}/3 Seats Active
            </span>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-zinc-900 mt-2">
            {initialGroup.name}
          </h1>
          <p className="text-xs font-bold text-zinc-600 mt-1">
            Different paths. One study circle. • Date: <span className="underline decoration-purple-500 decoration-2">{todayDate}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/study-room">
            <button className="paper-btn px-4 py-2.5 bg-emerald-400 text-zinc-900 hover:bg-emerald-300 flex items-center gap-2 text-sm">
              <Video className="h-4 w-4" />
              Open Study Room
            </button>
          </Link>
          <button
            onClick={() => {
              setEditingTask(null)
              setIsTaskDialogOpen(true)
            }}
            className="paper-btn px-4 py-2.5 bg-purple-500 text-white hover:bg-purple-600 flex items-center gap-2 text-sm"
          >
            <Plus className="h-4 w-4" />
            Add Goal
          </button>
        </div>
      </div>

      {/* 1. Today's Group Overview: 3 Member Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black tracking-tight text-zinc-900">
              The Study Trio
            </h2>
            <span className="paper-badge bg-yellow-200 text-xs">Live Sync</span>
          </div>
          <span className="text-xs font-bold text-zinc-500">
            Realtime database presence
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {memberSlots.map((m, index) => {
            if (!m) {
              return (
                <div
                  key={`empty-${index}`}
                  className="paper-box p-6 bg-[#F8F8F5] border-dashed border-2 border-zinc-400 flex flex-col items-center justify-center text-center text-zinc-500 min-h-[220px]"
                >
                  <div className="w-12 h-12 rounded-xl bg-zinc-200 border-2 border-zinc-900 flex items-center justify-center mb-2 shadow-[2px_2px_0px_#18181B]">
                    <Users className="h-6 w-6 text-zinc-700" />
                  </div>
                  <p className="text-sm font-black text-zinc-800">Seat {index + 1} Available</p>
                  <p className="text-xs font-medium text-zinc-600 mt-1 max-w-[200px]">
                    Share invite code:
                  </p>
                  <span className="paper-badge bg-yellow-300 text-zinc-900 font-mono font-black mt-1">
                    {initialGroup.invite_code}
                  </span>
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

      {/* 2. Study Time Summary Bento Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="paper-box p-4 bg-purple-50">
          <span className="paper-badge bg-purple-200 text-[10px] mb-2">My Time Today</span>
          <div className="text-3xl font-black font-mono text-purple-700 mt-1">
            {formatDuration(currentUserMember?.todaySeconds || 0)}
          </div>
          <p className="text-[11px] font-bold text-zinc-600 mt-1">
            {currentUserMember?.studyStatus === 'studying' ? '● Active segment running' : 'Logged segments'}
          </p>
        </div>

        {otherMembers[0] ? (
          <div className="paper-box p-4 bg-white">
            <span className="paper-badge bg-zinc-100 text-[10px] mb-2 truncate max-w-[150px]">
              {otherMembers[0].profiles.full_name}
            </span>
            <div className="text-3xl font-black font-mono text-zinc-900 mt-1">
              {formatDuration(otherMembers[0].todaySeconds)}
            </div>
            <p className="text-[11px] font-bold text-zinc-500 capitalize mt-1">
              Status: {otherMembers[0].studyStatus.replace('_', ' ')}
            </p>
          </div>
        ) : (
          <div className="paper-box p-4 bg-[#F8F8F5] border-dashed">
            <span className="paper-badge bg-zinc-200 text-[10px] mb-2">Friend 1</span>
            <div className="text-2xl font-bold font-mono text-zinc-400 mt-1">--:--</div>
            <p className="text-[11px] font-medium text-zinc-400 mt-1">Awaiting friend</p>
          </div>
        )}

        {otherMembers[1] ? (
          <div className="paper-box p-4 bg-white">
            <span className="paper-badge bg-zinc-100 text-[10px] mb-2 truncate max-w-[150px]">
              {otherMembers[1].profiles.full_name}
            </span>
            <div className="text-3xl font-black font-mono text-zinc-900 mt-1">
              {formatDuration(otherMembers[1].todaySeconds)}
            </div>
            <p className="text-[11px] font-bold text-zinc-500 capitalize mt-1">
              Status: {otherMembers[1].studyStatus.replace('_', ' ')}
            </p>
          </div>
        ) : (
          <div className="paper-box p-4 bg-[#F8F8F5] border-dashed">
            <span className="paper-badge bg-zinc-200 text-[10px] mb-2">Friend 2</span>
            <div className="text-2xl font-bold font-mono text-zinc-400 mt-1">--:--</div>
            <p className="text-[11px] font-medium text-zinc-400 mt-1">Awaiting friend</p>
          </div>
        )}

        <div className="paper-box p-4 bg-emerald-100">
          <span className="paper-badge bg-emerald-300 text-emerald-950 text-[10px] mb-2">
            Circle Total Today
          </span>
          <div className="text-3xl font-black font-mono text-emerald-800 mt-1">
            {formatDuration(totalGroupStudySeconds)}
          </div>
          <p className="text-[11px] font-bold text-emerald-900 mt-1">
            Combined focus hours
          </p>
        </div>
      </div>

      {/* 3. Today's Goals & Live Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black tracking-tight text-zinc-900">
                Today&apos;s Academic Targets
              </h2>
              <p className="text-xs font-medium text-zinc-600">
                Personal daily goals from each member. Updates sync live.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingTask(null)
                setIsTaskDialogOpen(true)
              }}
              className="paper-btn px-3 py-1.5 bg-yellow-300 text-zinc-900 hover:bg-yellow-200 text-xs flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              New Goal
            </button>
          </div>

          {/* Members' Task Sections */}
          {members.map((member) => {
            const memberTasks = tasks.filter((t) => t.user_id === member.user_id)
            const isMe = member.user_id === currentUserId
            const completedCount = memberTasks.filter((t) => t.is_completed).length

            return (
              <div
                key={member.user_id}
                className="paper-box p-5 bg-white space-y-3"
              >
                <div className="flex items-center justify-between border-b-2 border-zinc-900/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm text-zinc-900">
                      {member.profiles.full_name}
                    </span>
                    {isMe && (
                      <span className="paper-badge bg-purple-200 text-purple-900 text-[10px]">
                        YOU
                      </span>
                    )}
                  </div>
                  <span className="paper-badge bg-zinc-100 text-[10px] font-mono">
                    {completedCount} / {memberTasks.length} Completed
                  </span>
                </div>

                {memberTasks.length === 0 ? (
                  <p className="text-xs font-medium text-zinc-500 py-4 text-center">
                    {isMe
                      ? "You haven't added any goals for today yet. Click '+ New Goal' to list your syllabus topics!"
                      : `${member.profiles.full_name} hasn't listed any targets yet.`}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {memberTasks.map((task) => (
                      <TaskItem
                        key={task.id}
                        task={task}
                        isOwner={isMe}
                        onToggle={handleToggleTask}
                        onEdit={(t) => {
                          setEditingTask(t)
                          setIsTaskDialogOpen(true)
                        }}
                        onDelete={handleDeleteTask}
                      />
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* 4. Live Activity Feed */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black tracking-tight text-zinc-900">
              Live Activity
            </h2>
            <span className="paper-badge bg-emerald-200 text-[10px]">Active</span>
          </div>
          <ActivityFeed events={events} maxItems={12} />
        </div>
      </div>

      {/* Task Creation & Editing Dialog */}
      <TaskFormDialog
        open={isTaskDialogOpen}
        onClose={() => {
          setIsTaskDialogOpen(false)
          setEditingTask(null)
        }}
        initialTask={editingTask}
        defaultDate={todayDate}
        onSuccess={() => {
          startTransition(() => router.refresh())
        }}
      />
    </div>
  )
}
