'use client'

import { useState } from 'react'
import { useStudyTimer } from '@/hooks/use-study-timer'
import { startStudySession, pauseStudySession, resumeStudySession, endStudySession } from '@/actions/sessions'
import { StudySession } from '@/types/database.types'
import { formatTimerDisplay } from '@/lib/utils'
import { Play, Pause, Square, Loader2, Sparkles, Clock } from 'lucide-react'
import { toast } from 'sonner'

interface StudyTimerProps {
  initialSession: StudySession | null
  todayTotalSeconds?: number
  onSessionStateChange?: () => void
}

export function StudyTimer({
  initialSession,
  todayTotalSeconds = 0,
  onSessionStateChange,
}: StudyTimerProps) {
  const { status, elapsedSeconds, activeSession, syncSession, handleSessionUpdate } =
    useStudyTimer(initialSession)
  const [loadingAction, setLoadingAction] = useState<string | null>(null)

  const handleStart = async () => {
    if (loadingAction) return
    try {
      setLoadingAction('start')
      const res = await startStudySession()
      if (res.success && res.data) {
        handleSessionUpdate(
          {
            id: res.data.session_id,
            started_at: res.data.started_at,
            status: 'active',
            group_id: '',
            user_id: '',
            ended_at: null,
            duration_seconds: null,
            created_at: res.data.started_at,
          },
          'active'
        )
        toast.success('Focus session started! Make it count.')
        onSessionStateChange?.()
      } else {
        toast.error(res.error || 'Failed to start timer')
        await syncSession()
      }
    } catch {
      toast.error('Network error starting session')
    } finally {
      setLoadingAction(null)
    }
  }

  const handlePause = async () => {
    if (loadingAction) return
    try {
      setLoadingAction('pause')
      const res = await pauseStudySession()
      if (res.success) {
        handleSessionUpdate(null, 'paused')
        toast.info("Session paused. Take a quick breath, you're doing great!")
        onSessionStateChange?.()
      } else {
        toast.error(res.error || 'Failed to pause timer')
        await syncSession()
      }
    } catch {
      toast.error('Network error pausing session')
    } finally {
      setLoadingAction(null)
    }
  }

  const handleResume = async () => {
    if (loadingAction) return
    try {
      setLoadingAction('resume')
      const res = await resumeStudySession()
      if (res.success && res.data) {
        handleSessionUpdate(
          {
            id: res.data.session_id,
            started_at: res.data.started_at,
            status: 'active',
            group_id: '',
            user_id: '',
            ended_at: null,
            duration_seconds: null,
            created_at: res.data.started_at,
          },
          'active'
        )
        toast.success('Welcome back! Timer resumed.')
        onSessionStateChange?.()
      } else {
        toast.error(res.error || 'Failed to resume timer')
        await syncSession()
      }
    } catch {
      toast.error('Network error resuming session')
    } finally {
      setLoadingAction(null)
    }
  }

  const handleEnd = async () => {
    if (loadingAction) return
    if (!confirm('End your current study session block for today?')) return
    try {
      setLoadingAction('end')
      const res = await endStudySession()
      if (res.success) {
        handleSessionUpdate(null, 'idle')
        toast.success('Study session ended and logged to your records!')
        onSessionStateChange?.()
      } else {
        toast.error(res.error || 'Failed to end timer')
        await syncSession()
      }
    } catch {
      toast.error('Network error ending session')
    } finally {
      setLoadingAction(null)
    }
  }

  const isStudying = status === 'active'
  const isPaused = status === 'paused'

  return (
    <div className="paper-box p-6 sm:p-8 bg-white text-center relative overflow-hidden">
      {/* Status indicator sticker */}
      <div className="inline-flex items-center gap-2 mb-6">
        {isStudying && (
          <span className="paper-badge bg-emerald-200 text-zinc-900 px-3.5 py-1 text-xs font-black">
            <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse mr-1.5 inline-block" />
            Currently Studying
          </span>
        )}
        {isPaused && (
          <span className="paper-badge bg-amber-200 text-zinc-900 px-3.5 py-1 text-xs font-black">
            <span className="h-2 w-2 rounded-full bg-amber-600 mr-1.5 inline-block" />
            Timer Paused (On Break)
          </span>
        )}
        {!isStudying && !isPaused && (
          <span className="paper-badge bg-yellow-200 text-zinc-900 px-3.5 py-1 text-xs font-black">
            <Sparkles className="h-3.5 w-3.5 mr-1 inline-block" />
            Ready for your session
          </span>
        )}
      </div>

      {/* Chunky Inset Clock Display */}
      <div className="my-2 p-6 sm:p-8 rounded-2xl border-2 border-zinc-900 bg-[#F8F8F5] shadow-[inset_3px_3px_0px_rgba(0,0,0,0.08)] max-w-lg mx-auto">
        <div className="font-mono text-6xl sm:text-7xl font-black tracking-tight timer-display text-zinc-900 select-none">
          {formatTimerDisplay(elapsedSeconds)}
        </div>
        <p className="text-xs uppercase tracking-widest text-zinc-500 font-black mt-3">
          {isStudying ? 'Current Study Segment Elapsed' : isPaused ? 'Segment Paused' : '00:00:00 (Idle)'}
        </p>
      </div>

      {/* Tactile Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-4 mt-8 w-full max-w-md mx-auto">
        {!isStudying && !isPaused && (
          <button
            disabled={loadingAction !== null}
            onClick={handleStart}
            className="paper-btn w-full sm:w-auto flex-1 min-w-[200px] h-13 px-6 bg-emerald-400 text-zinc-900 hover:bg-emerald-300 text-base font-black flex items-center justify-center gap-2 shadow-[4px_4px_0px_#18181B]"
          >
            {loadingAction === 'start' ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Play className="h-5 w-5 fill-current" />
            )}
            Start Studying
          </button>
        )}

        {isStudying && (
          <>
            <button
              disabled={loadingAction !== null}
              onClick={handlePause}
              className="paper-btn flex-1 min-w-[150px] h-13 px-5 bg-amber-300 text-zinc-900 hover:bg-amber-200 text-base font-black flex items-center justify-center gap-2 shadow-[4px_4px_0px_#18181B]"
            >
              {loadingAction === 'pause' ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Pause className="h-5 w-5" />
              )}
              I&apos;m Leaving
            </button>
            <button
              disabled={loadingAction !== null}
              onClick={handleEnd}
              className="paper-btn h-13 px-5 bg-rose-400 text-zinc-900 hover:bg-rose-300 text-base font-black flex items-center justify-center gap-2 shadow-[4px_4px_0px_#18181B]"
            >
              {loadingAction === 'end' ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Square className="h-4 w-4" />
              )}
              End Session
            </button>
          </>
        )}

        {isPaused && (
          <>
            <button
              disabled={loadingAction !== null}
              onClick={handleResume}
              className="paper-btn flex-1 min-w-[160px] h-13 px-6 bg-purple-400 text-zinc-900 hover:bg-purple-300 text-base font-black flex items-center justify-center gap-2 shadow-[4px_4px_0px_#18181B]"
            >
              {loadingAction === 'resume' ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Play className="h-5 w-5 fill-current" />
              )}
              Resume Studying
            </button>
            <button
              disabled={loadingAction !== null}
              onClick={handleEnd}
              className="paper-btn h-13 px-5 bg-white text-zinc-900 hover:bg-zinc-100 text-base font-black flex items-center justify-center gap-2 shadow-[4px_4px_0px_#18181B]"
            >
              {loadingAction === 'end' ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Square className="h-4 w-4" />
              )}
              Finish Session
            </button>
          </>
        )}
      </div>

      <div className="mt-6 pt-4 border-t-2 border-zinc-900/10 text-xs font-bold text-zinc-600 flex items-center justify-center gap-1.5">
        <Clock className="h-3.5 w-3.5 text-zinc-800" />
        <span>Today&apos;s accumulated study duration: </span>
        <span className="font-mono text-zinc-900 font-black underline decoration-yellow-400 decoration-2">
          {Math.floor(todayTotalSeconds / 3600)}h {Math.floor((todayTotalSeconds % 3600) / 60)}m
        </span>
      </div>
    </div>
  )
}
