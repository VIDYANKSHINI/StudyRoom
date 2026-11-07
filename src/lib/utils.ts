import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60

  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  if (minutes > 0) {
    return `${minutes}m ${secs}s`
  }
  return `${secs}s`
}

export function formatDurationLong(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60

  const parts: string[] = []
  if (hours > 0) parts.push(`${hours} hour${hours !== 1 ? 's' : ''}`)
  if (minutes > 0) parts.push(`${minutes} minute${minutes !== 1 ? 's' : ''}`)
  if (secs > 0 && hours === 0) parts.push(`${secs} second${secs !== 1 ? 's' : ''}`)

  return parts.join(' ') || '0 seconds'
}

export function formatTimerDisplay(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60

  return [
    hours.toString().padStart(2, '0'),
    minutes.toString().padStart(2, '0'),
    secs.toString().padStart(2, '0'),
  ].join(':')
}

export function getElapsedSeconds(startedAt: string): number {
  return Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)
}

export function formatRelativeTime(dateStr: string): string {
  return formatDistanceToNow(new Date(dateStr), { addSuffix: true })
}

export function formatDate(dateStr: string, fmt = 'MMM d, yyyy'): string {
  return format(new Date(dateStr), fmt)
}

export function formatDateTime(dateStr: string): string {
  return format(new Date(dateStr), 'MMM d, yyyy h:mm a')
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

export function getStudyStatusColor(status: string): string {
  switch (status) {
    case 'studying': return 'text-green-500'
    case 'paused': return 'text-yellow-500'
    case 'completed': return 'text-blue-500'
    default: return 'text-muted-foreground'
  }
}

export function getStudyStatusLabel(status: string): string {
  switch (status) {
    case 'studying': return 'Studying'
    case 'paused': return 'On Break'
    case 'completed': return 'Done for Today'
    default: return 'Not Started'
  }
}

export function getPriorityColor(priority: string): string {
  switch (priority) {
    case 'high': return 'text-red-500 bg-red-50 dark:bg-red-950'
    case 'medium': return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-950'
    case 'low': return 'text-green-600 bg-green-50 dark:bg-green-950'
    default: return 'text-muted-foreground'
  }
}

export function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}

export function getEventIcon(eventType: string): string {
  switch (eventType) {
    case 'study_started': return '▶️'
    case 'study_paused': return '⏸️'
    case 'study_resumed': return '▶️'
    case 'study_ended': return '⏹️'
    case 'task_completed': return '✅'
    case 'task_added': return '➕'
    case 'task_updated': return '✏️'
    case 'meet_updated': return '📹'
    case 'member_joined': return '👋'
    default: return '📌'
  }
}

export function getEventDescription(eventType: string, metadata?: Record<string, unknown>): string {
  switch (eventType) {
    case 'study_started': return 'started studying'
    case 'study_paused': return 'paused their study session'
    case 'study_resumed': return 'resumed studying'
    case 'study_ended': return 'ended their study session'
    case 'task_completed': return `completed "${metadata?.task_title || 'a task'}"`
    case 'task_added': return 'added a new task'
    case 'task_updated': return 'updated a task'
    case 'meet_updated': return 'updated the Google Meet link'
    case 'member_joined': return 'joined the study circle'
    default: return 'performed an action'
  }
}
