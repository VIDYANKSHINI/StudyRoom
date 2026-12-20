'use client'

import { useEffect, useMemo, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'

type RealtimeCallback = (payload: Record<string, unknown>) => void

export function useGroupRealtime(
  groupId: string | null,
  callbacks: {
    onTaskChange?: RealtimeCallback
    onSessionChange?: RealtimeCallback
    onEventChange?: RealtimeCallback
    onGroupChange?: RealtimeCallback
  }
) {
  const supabase = useMemo(() => createClient(), [])
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const callbacksRef = useRef(callbacks)

  useEffect(() => {
    callbacksRef.current = callbacks
  }, [callbacks])

  useEffect(() => {
    if (!groupId) return

    let retryTimer: ReturnType<typeof setTimeout> | null = null
    let isDisposed = false

    const connect = () => {
      if (isDisposed) return

      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
      }

      const channel = supabase
        .channel(`group-${groupId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'tasks',
            filter: `group_id=eq.${groupId}`,
          },
          (payload) => callbacksRef.current.onTaskChange?.(payload as Record<string, unknown>)
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'study_sessions',
            filter: `group_id=eq.${groupId}`,
          },
          (payload) => callbacksRef.current.onSessionChange?.(payload as Record<string, unknown>)
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'study_events',
            filter: `group_id=eq.${groupId}`,
          },
          (payload) => callbacksRef.current.onEventChange?.(payload as Record<string, unknown>)
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'groups',
            filter: `id=eq.${groupId}`,
          },
          (payload) => callbacksRef.current.onGroupChange?.(payload as Record<string, unknown>)
        )
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR' && !isDisposed) {
            console.error('Realtime channel error, reconnecting...')
            retryTimer = setTimeout(connect, 3000)
          }
        })

      channelRef.current = channel
    }

    connect()

    return () => {
      isDisposed = true
      if (retryTimer) clearTimeout(retryTimer)
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
      }
    }
  }, [groupId, supabase])
}

export function useMemberStatus(groupId: string | null, onUpdate: () => void) {
  const supabase = createClient()
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)

  useEffect(() => {
    if (!groupId) return

    const channel = supabase
      .channel(`member-status-${groupId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'study_sessions',
          filter: `group_id=eq.${groupId}`,
        },
        () => onUpdate()
      )
      .subscribe()

    channelRef.current = channel

    return () => {
      supabase.removeChannel(channel)
    }
  }, [groupId, onUpdate, supabase])
}

