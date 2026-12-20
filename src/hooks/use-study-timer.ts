'use client'

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getElapsedSeconds } from '@/lib/utils'
import type { StudySession } from '@/types/database.types'

export type TimerStatus = 'idle' | 'active' | 'paused'

export function useStudyTimer(initialSession: StudySession | null) {
  const [status, setStatus] = useState<TimerStatus>(
    initialSession?.status === 'active' ? 'active' : 'idle'
  )
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [activeSession, setActiveSession] = useState<StudySession | null>(initialSession)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const supabase = useMemo(() => createClient(), [])

  // Calculate elapsed from server timestamp
  const updateElapsed = useCallback(() => {
    if (activeSession?.status === 'active' && activeSession.started_at) {
      setElapsedSeconds(getElapsedSeconds(activeSession.started_at))
    }
  }, [activeSession])

  useEffect(() => {
    let initialTick: ReturnType<typeof setTimeout> | null = null

    if (status === 'active') {
      initialTick = setTimeout(updateElapsed, 0)
      intervalRef.current = setInterval(updateElapsed, 1000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    return () => {
      if (initialTick) clearTimeout(initialTick)
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [status, updateElapsed])

  // Sync with backend on mount and after operations
  const syncSession = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: sessionData } = await supabase
      .from('study_sessions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle()

    const session = sessionData as StudySession | null

    if (session) {
      setActiveSession(session)
      setStatus('active')
      setElapsedSeconds(getElapsedSeconds(session.started_at))
    } else {
      // Check for paused session indicator
      const { data: lastSessionData } = await supabase
        .from('study_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      const lastSession = lastSessionData as StudySession | null

      if (lastSession?.status === 'paused') {
        setStatus('paused')
        setActiveSession(null)
      } else {
        setStatus('idle')
        setActiveSession(null)
      }
    }
  }, [supabase])

  useEffect(() => {
    const timer = setTimeout(() => {
      void syncSession()
    }, 0)
    return () => clearTimeout(timer)
  }, [syncSession])

  const handleSessionUpdate = useCallback((newSession: StudySession | null, newStatus: TimerStatus) => {
    setActiveSession(newSession)
    setStatus(newStatus)
    if (newSession?.status === 'active') {
      setElapsedSeconds(getElapsedSeconds(newSession.started_at))
    }
  }, [])

  return {
    status,
    elapsedSeconds,
    activeSession,
    syncSession,
    handleSessionUpdate,
  }
}
