'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Task } from '@/types/database.types'
import { TaskItem } from '@/components/shared/task-item'
import { TaskFormDialog } from '@/components/goals/task-form'
import { toggleTaskCompletion, deleteTask } from '@/actions/tasks'
import { useGroupRealtime } from '@/hooks/use-realtime'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus, CheckSquare, ListTodo, Calendar, Filter } from 'lucide-react'
import { toast } from 'sonner'

interface MemberInfo {
  user_id: string
  full_name: string
  avatar_url: string | null
}

interface GoalsViewProps {
  groupId: string
  tasks: (Task & { profiles: { full_name: string; avatar_url: string | null } })[]
  members: MemberInfo[]
  currentUserId: string
  selectedDate: string
}

export function GoalsView({
  groupId,
  tasks,
  members,
  currentUserId,
  selectedDate,
}: GoalsViewProps) {
  const router = useRouter()
  const [date, setDate] = useState(selectedDate)
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'completed'>('all')
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [selectedMember, setSelectedMember] = useState<string>('all')

  // Realtime subscription
  useGroupRealtime(groupId, {
    onTaskChange: () => router.refresh(),
  })

  const handleDateChange = (newDate: string) => {
    setDate(newDate)
    router.push(`/goals?date=${newDate}`)
  }

  const handleToggle = async (taskId: string, currentCompleted: boolean) => {
    const res = await toggleTaskCompletion(taskId, !currentCompleted)
    if (res.success) {
      toast.success(!currentCompleted ? 'Goal completed! 🎉' : 'Goal moved to pending')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to update goal')
    }
  }

  const handleDelete = async (taskId: string) => {
    const res = await deleteTask(taskId)
    if (res.success) {
      toast.success('Task goal removed')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to delete task')
    }
  }

  // Filter tasks
  const filteredTasks = tasks.filter((t) => {
    if (selectedMember !== 'all' && t.user_id !== selectedMember) return false
    if (activeTab === 'pending' && t.is_completed) return false
    if (activeTab === 'completed' && !t.is_completed) return false
    return true
  })

  const completedCount = tasks.filter((t) => t.is_completed).length
  const totalCount = tasks.length
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-5 rounded-2xl border border-border shadow-sm">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Academic Daily Goals</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Plan and share academic milestones with your group of friends.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-muted px-3 py-1.5 rounded-xl border border-border text-xs">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <input
              type="date"
              value={date}
              onChange={(e) => handleDateChange(e.target.value)}
              className="bg-transparent font-medium focus:outline-none"
            />
          </div>

          <Button
            onClick={() => {
              setEditingTask(null)
              setIsTaskModalOpen(true)
            }}
            className="text-white"
            style={{ backgroundColor: '#7766D8' }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Goal
          </Button>
        </div>
      </div>

      {/* Progress & Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-1 bg-card rounded-2xl border border-border p-4 flex flex-col justify-center">
          <p className="text-xs text-muted-foreground font-medium">Completion Rate</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-[#299D75]">{progressPercent}%</span>
            <span className="text-xs text-muted-foreground">
              ({completedCount}/{totalCount} tasks)
            </span>
          </div>
        </div>

        <div className="md:col-span-3 bg-card rounded-2xl border border-border p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          {/* Status Tabs */}
          <Tabs
            value={activeTab}
            onValueChange={(val: any) => setActiveTab(val)}
            className="w-full sm:w-auto"
          >
            <TabsList className="grid grid-cols-3 w-full sm:w-[280px]">
              <TabsTrigger value="all">All ({tasks.length})</TabsTrigger>
              <TabsTrigger value="pending">
                Pending ({tasks.filter((t) => !t.is_completed).length})
              </TabsTrigger>
              <TabsTrigger value="completed">
                Done ({completedCount})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Member Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted-foreground mr-1 flex items-center gap-1">
              <Filter className="h-3 w-3" /> Filter:
            </span>
            <button
              onClick={() => setSelectedMember('all')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                selectedMember === 'all'
                  ? 'bg-primary text-white'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
              style={selectedMember === 'all' ? { backgroundColor: '#7766D8' } : undefined}
            >
              All Friends
            </button>
            {members.map((m) => (
              <button
                key={m.user_id}
                onClick={() => setSelectedMember(m.user_id)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  selectedMember === m.user_id
                    ? 'bg-primary text-white'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
                style={selectedMember === m.user_id ? { backgroundColor: '#7766D8' } : undefined}
              >
                {m.full_name.split(' ')[0]} {m.user_id === currentUserId ? '(You)' : ''}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Task List Section */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-2xl border border-dashed border-border p-8">
            <ListTodo className="h-10 w-10 text-muted-foreground/60 mx-auto mb-3" />
            <h3 className="text-base font-semibold">No goals found for this date</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Add your targets for today or switch to another date to inspect past academic milestones.
            </p>
            <Button
              onClick={() => {
                setEditingTask(null)
                setIsTaskModalOpen(true)
              }}
              size="sm"
              className="mt-4 text-white"
              style={{ backgroundColor: '#7766D8' }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add a New Goal
            </Button>
          </div>
        ) : (
          filteredTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              isOwner={task.user_id === currentUserId}
              onToggle={handleToggle}
              onEdit={(t) => {
                setEditingTask(t)
                setIsTaskModalOpen(true)
              }}
              onDelete={handleDelete}
            />
          ))
        )}
      </div>

      {/* Task Form Modal */}
      <TaskFormDialog
        open={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false)
          setEditingTask(null)
        }}
        initialTask={editingTask}
        defaultDate={date}
        onSuccess={() => router.refresh()}
      />
    </div>
  )
}
