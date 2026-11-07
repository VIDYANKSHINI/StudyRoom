'use client'

import { useEffect, useRef, useCallback } from 'react'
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
  const supabase = createClient()
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)

  const subscribe = useCallback(() => {
    if (!groupId) return

    // Clean up existing subscription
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
        (payload) => callbacks.onTaskChange?.(payload as Record<string, unknown>)
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'study_sessions',
          filter: `group_id=eq.${groupId}`,
        },
        (payload) => callbacks.onSessionChange?.(payload as Record<string, unknown>)
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'study_events',
          filter: `group_id=eq.${groupId}`,
        },
        (payload) => callbacks.onEventChange?.(payload as Record<string, unknown>)
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'groups',
          filter: `id=eq.${groupId}`,
        },
        (payload) => callbacks.onGroupChange?.(payload as Record<string, unknown>)
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR') {
          console.error('Realtime channel error, reconnecting...')
          setTimeout(subscribe, 3000)
        }
      })

    channelRef.current = channel
  }, [groupId, supabase, callbacks])

  useEffect(() => {
    subscribe()

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
      }
    }
  }, [subscribe])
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

