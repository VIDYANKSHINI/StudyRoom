import { StudyEventWithProfile } from '@/types/database.types'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { getInitials, formatRelativeTime, getEventIcon, getEventDescription } from '@/lib/utils'

interface ActivityFeedProps {
  events: StudyEventWithProfile[]
  maxItems?: number
}

export function ActivityFeed({ events, maxItems = 15 }: ActivityFeedProps) {
  const displayEvents = events.slice(0, maxItems)

  if (displayEvents.length === 0) {
    return (
      <div className="text-center py-8 text-xs font-bold text-zinc-500 border-2 border-dashed border-zinc-900 rounded-2xl bg-white p-4">
        No recent activity logged yet. Start studying or add a task!
      </div>
    )
  }

  return (
    <div className="space-y-2.5">
      {displayEvents.map((event) => {
        const metadata = (event.metadata as Record<string, unknown>) || {}
        const description = getEventDescription(event.event_type, metadata)
        const icon = getEventIcon(event.event_type)
        const memberName = event.profiles?.full_name || 'Circle Member'

        return (
          <div
            key={event.id}
            className="flex items-center gap-3 p-3 rounded-xl bg-white border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] text-xs transition-all"
          >
            <div className="relative">
              <Avatar className="h-8 w-8 border-1.5 border-zinc-900">
                <AvatarFallback
                  className="text-white text-[10px] font-black"
                  style={{ background: '#7C3AED' }}
                >
                  {getInitials(memberName)}
                </AvatarFallback>
              </Avatar>
              <span className="absolute -bottom-1 -right-1 text-xs">
                {icon}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <p className="truncate text-xs font-medium">
                <span className="font-black text-zinc-900">{memberName}</span>{' '}
                <span className="text-zinc-600">{description}</span>
              </p>
              <p className="text-[10px] font-bold text-zinc-400 mt-0.5">
                {formatRelativeTime(event.created_at)}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
