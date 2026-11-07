'use client'

import { useState } from 'react'
import { Task } from '@/types/database.types'
import { Checkbox } from '@/components/ui/checkbox'
import { formatRelativeTime } from '@/lib/utils'
import { Clock, Trash2, Edit2, Loader2, Check } from 'lucide-react'

interface TaskItemProps {
  task: Task & { profiles?: { full_name: string; avatar_url: string | null } }
  isOwner: boolean
  onToggle?: (taskId: string, currentCompleted: boolean) => Promise<void>
  onEdit?: (task: Task) => void
  onDelete?: (taskId: string) => Promise<void>
}

export function TaskItem({
  task,
  isOwner,
  onToggle,
  onEdit,
  onDelete,
}: TaskItemProps) {
  const [isToggling, setIsToggling] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleToggle = async () => {
    if (!isOwner || !onToggle || isToggling) return
    try {
      setIsToggling(true)
      await onToggle(task.id, task.is_completed)
    } finally {
      setIsToggling(false)
    }
  }

  const handleDelete = async () => {
    if (!isOwner || !onDelete || isDeleting) return
    if (!confirm('Are you sure you want to delete this goal task?')) return
    try {
      setIsDeleting(true)
      await onDelete(task.id)
    } finally {
      setIsDeleting(false)
    }
  }

  const priorityBadge = {
    high: 'bg-rose-200 text-rose-950',
    medium: 'bg-yellow-200 text-amber-950',
    low: 'bg-emerald-200 text-emerald-950',
  }[task.priority]

  return (
    <div
      className={`group flex items-start justify-between gap-3 p-3.5 rounded-xl border-2 border-zinc-900 transition-all ${
        task.is_completed
          ? 'bg-[#F1F1EB] opacity-75 shadow-none'
          : 'bg-white shadow-[3px_3px_0px_0px_#18181B] hover:shadow-[4px_4px_0px_0px_#18181B]'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="pt-0.5">
          {isToggling ? (
            <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
          ) : (
            <button
              type="button"
              disabled={!isOwner}
              onClick={handleToggle}
              className={`w-5 h-5 rounded-md border-2 border-zinc-900 flex items-center justify-center transition-all ${
                task.is_completed
                  ? 'bg-emerald-400 text-zinc-900'
                  : 'bg-white hover:bg-zinc-100'
              } ${!isOwner ? 'cursor-default opacity-80' : 'cursor-pointer'}`}
            >
              {task.is_completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
            </button>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-sm font-bold leading-tight ${
                task.is_completed
                  ? 'line-through text-zinc-500'
                  : 'text-zinc-900'
              }`}
            >
              {task.title}
            </span>

            {task.subject && (
              <span className="paper-badge bg-purple-100 text-purple-900 text-[10px] py-0 px-2 h-5">
                {task.subject}
              </span>
            )}

            <span
              className={`paper-badge capitalize text-[10px] py-0 px-2 h-5 ${priorityBadge}`}
            >
              {task.priority}
            </span>
          </div>

          {task.description && (
            <p className="text-xs text-zinc-600 font-medium mt-1.5 line-clamp-2">
              {task.description}
            </p>
          )}

          <div className="flex items-center gap-3 text-[11px] font-semibold text-zinc-500 mt-2">
            {task.estimated_minutes && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {task.estimated_minutes} min
              </span>
            )}
            {task.completed_at ? (
              <span>✓ Finished {formatRelativeTime(task.completed_at)}</span>
            ) : (
              <span>Added {formatRelativeTime(task.created_at)}</span>
            )}
          </div>
        </div>
      </div>

      {isOwner && (
        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {onEdit && (
            <button
              type="button"
              className="p-1 rounded-lg border-1.5 border-zinc-900 bg-white hover:bg-zinc-100 text-zinc-700"
              onClick={() => onEdit(task)}
              disabled={isDeleting}
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              className="p-1 rounded-lg border-1.5 border-zinc-900 bg-white hover:bg-rose-100 text-rose-700"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
