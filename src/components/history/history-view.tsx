'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Task, StudySession, StudyEventWithProfile } from '@/types/database.types'
import { formatDuration, formatDate, formatDateTime, getInitials, getPriorityColor } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  Calendar as CalendarIcon,
  Play,
  CheckSquare,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

interface MemberHistoryData {
  user_id: string
  full_name: string
  avatar_url: string | null
  todaySeconds: number
  yesterdaySeconds: number
}

interface HistoryViewProps {
  currentDate: string
  members: MemberHistoryData[]
  daySessions: (StudySession & { profiles?: { full_name: string; avatar_url: string | null } })[]
  dayTasks: (Task & { profiles?: { full_name: string; avatar_url: string | null } })[]
  dayEvents: StudyEventWithProfile[]
  monthActivityMap: Record<string, number> // date string -> total seconds
  initialYear: number
  initialMonth: number // 1-12
}

export function HistoryView({
  currentDate,
  members,
  daySessions,
  dayTasks,
  dayEvents,
  monthActivityMap,
  initialYear,
  initialMonth,
}: HistoryViewProps) {
  const router = useRouter()
  const [year, setYear] = useState(initialYear)
  const [month, setMonth] = useState(initialMonth)

  const handlePrevMonth = () => {
    let newMonth = month - 1
    let newYear = year
    if (newMonth < 1) {
      newMonth = 12
      newYear -= 1
    }
    setMonth(newMonth)
    setYear(newYear)
    router.push(`/history?year=${newYear}&month=${newMonth}&date=${currentDate}`)
  }

  const handleNextMonth = () => {
    let newMonth = month + 1
    let newYear = year
    if (newMonth > 12) {
      newMonth = 1
      newYear += 1
    }
    setMonth(newMonth)
    setYear(newYear)
    router.push(`/history?year=${newYear}&month=${newMonth}&date=${currentDate}`)
  }

  const handleSelectDate = (dateStr: string) => {
    router.push(`/history?year=${year}&month=${month}&date=${dateStr}`)
  }

  // Generate calendar days
  const firstDay = new Date(year, month - 1, 1).getDay() // 0 = Sunday
  const daysInMonth = new Date(year, month, 0).getDate()
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ]

  const calendarDays: { dayNum: number; dateStr: string; studySeconds: number }[] = []
  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    calendarDays.push({
      dayNum: d,
      dateStr: dStr,
      studySeconds: monthActivityMap[dStr] || 0,
    })
  }

  const completedDayTasks = dayTasks.filter((t) => t.is_completed)
  const pendingDayTasks = dayTasks.filter((t) => !t.is_completed)
  const totalDaySeconds = daySessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0)

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Study History & Log Archive</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Permanent records of study hours, task completions, and daily sessions.
        </p>
      </div>

      {/* Overview Cards: Today vs Yesterday for each member */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {members.map((m) => (
          <Card key={m.user_id} className="border-border">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="text-[10px] font-bold text-white bg-[#7766D8]">
                    {getInitials(m.full_name)}
                  </AvatarFallback>
                </Avatar>
                <CardTitle className="text-sm font-semibold truncate">
                  {m.full_name}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-muted p-2 rounded-lg">
                  <span className="text-[10px] text-muted-foreground block">Today</span>
                  <span className="font-bold font-mono text-[#299D75]">
                    {formatDuration(m.todaySeconds)}
                  </span>
                </div>
                <div className="bg-muted p-2 rounded-lg">
                  <span className="text-[10px] text-muted-foreground block">Yesterday</span>
                  <span className="font-bold font-mono text-muted-foreground">
                    {formatDuration(m.yesterdaySeconds)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Monthly Calendar View */}
        <div className="lg:col-span-5 bg-card rounded-2xl border border-border p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-[#7766D8]" />
              {monthNames[month - 1]} {year}
            </h2>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handlePrevMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleNextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Calendar Table */}
          <div>
            <div className="grid grid-cols-7 text-center text-[11px] font-bold text-muted-foreground mb-2">
              <span>Su</span>
              <span>Mo</span>
              <span>Tu</span>
              <span>We</span>
              <span>Th</span>
              <span>Fr</span>
              <span>Sa</span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center">
              {/* Empty padding cells for first week */}
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} className="h-10" />
              ))}

              {calendarDays.map((item) => {
                const isSelected = item.dateStr === currentDate
                const hasStudied = item.studySeconds > 0

                return (
                  <button
                    key={item.dateStr}
                    onClick={() => handleSelectDate(item.dateStr)}
                    className={`h-11 rounded-xl flex flex-col items-center justify-center transition-all text-xs relative ${
                      isSelected
                        ? 'bg-[#7766D8] text-white font-bold shadow-md'
                        : hasStudied
                        ? 'bg-muted hover:bg-muted/80 text-foreground font-semibold'
                        : 'hover:bg-muted/50 text-muted-foreground'
                    }`}
                  >
                    <span>{item.dayNum}</span>
                    {hasStudied && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full mt-0.5 ${
                          isSelected ? 'bg-white' : 'bg-[#299D75]'
                        }`}
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-muted-foreground pt-3 border-t border-border">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#299D75]" />
              <span>Studied on this date</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#7766D8]" />
              <span>Selected date</span>
            </div>
          </div>
        </div>

        {/* Right Column: Selected Date Drilldown */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-card rounded-2xl border border-border p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border pb-4 gap-2">
              <div>
                <span className="text-xs text-muted-foreground">Inspecting Date</span>
                <h3 className="text-lg font-bold">{formatDate(currentDate, 'EEEE, MMMM d, yyyy')}</h3>
              </div>
              <Badge
                variant="outline"
                className="text-xs font-mono font-bold text-[#299D75] border-[#299D75]/30 bg-[#299D75]/5 px-3 py-1 self-start sm:self-auto"
              >
                Total Study: {formatDuration(totalDaySeconds)}
              </Badge>
            </div>

            {/* Sessions on this date */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#7766D8]" /> Study Sessions Logged ({daySessions.length})
              </h4>
              {daySessions.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3">
                  No recorded study sessions on this date.
                </p>
              ) : (
                <div className="space-y-2">
                  {daySessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-muted/40 border border-border text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Play className="h-3 w-3 text-[#299D75] fill-current" />
                        <span className="font-semibold text-foreground">
                          {s.profiles?.full_name || 'Member'}
                        </span>
                        <span className="text-muted-foreground">
                          {formatDateTime(s.started_at)}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-foreground">
                        {formatDuration(s.duration_seconds || 0)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tasks on this date */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <CheckSquare className="h-3.5 w-3.5 text-[#299D75]" /> Academic Tasks ({dayTasks.length})
                </h4>
                <span className="text-xs text-muted-foreground font-mono">
                  {completedDayTasks.length} Completed / {pendingDayTasks.length} Pending
                </span>
              </div>

              {dayTasks.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3">
                  No tasks tracked on this date.
                </p>
              ) : (
                <div className="space-y-2">
                  {dayTasks.map((t) => (
                    <div
                      key={t.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border border-border text-xs ${
                        t.is_completed ? 'bg-muted/40 opacity-75' : 'bg-card'
                      }`}
                    >
                      <CheckCircle2
                        className={`h-4 w-4 mt-0.5 flex-shrink-0 ${
                          t.is_completed ? 'text-[#299D75]' : 'text-muted-foreground'
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`font-semibold ${
                              t.is_completed ? 'line-through text-muted-foreground' : ''
                            }`}
                          >
                            {t.title}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            • {t.profiles?.full_name || 'Member'}
                          </span>
                          {t.subject && (
                            <Badge variant="outline" className="text-[10px] py-0 h-4">
                              {t.subject}
                            </Badge>
                          )}
                          <Badge
                            variant="outline"
                            className={`text-[10px] capitalize py-0 h-4 ${getPriorityColor(t.priority)}`}
                          >
                            {t.priority}
                          </Badge>
                        </div>
                        {t.description && (
                          <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                            {t.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
