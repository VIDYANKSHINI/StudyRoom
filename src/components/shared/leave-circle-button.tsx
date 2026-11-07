'use client'

import { useState } from 'react'
import { leaveCircle } from '@/actions/groups'
import { LogOut, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface LeaveCircleButtonProps {
  className?: string
  variant?: 'button' | 'dropdown'
}

export function LeaveCircleButton({ className = '', variant = 'button' }: LeaveCircleButtonProps) {
  const [isLeaving, setIsLeaving] = useState(false)

  const handleLeave = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const confirmed = window.confirm(
      'Are you sure you want to leave this study circle? You can always rejoin using the invite code later.'
    )
    if (!confirmed) return

    try {
      setIsLeaving(true)
      const res = await leaveCircle()
      if (res?.success) {
        toast.success('You have left the circle.')
        window.location.href = '/group'
      } else if (res?.error) {
        toast.error(res.error)
        setIsLeaving(false)
      } else {
        window.location.href = '/group'
      }
    } catch (err: any) {
      if (err?.message?.includes('NEXT_REDIRECT')) {
        window.location.href = '/group'
      } else {
        toast.error('Failed to leave circle. Please try again.')
        setIsLeaving(false)
      }
    }
  }

  if (variant === 'dropdown') {
    return (
      <button
        type="button"
        onClick={handleLeave}
        disabled={isLeaving}
        className="w-full flex items-center gap-2 text-left font-bold text-xs text-amber-700 p-2 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
      >
        {isLeaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
        Leave Circle
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleLeave}
      disabled={isLeaving}
      className={`paper-btn px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-950 border-2 border-zinc-900 rounded-xl text-xs font-black flex items-center gap-2 shadow-[2px_2px_0px_#18181B] transition-all cursor-pointer ${className}`}
    >
      {isLeaving ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" /> Leaving Circle...
        </>
      ) : (
        <>
          <LogOut className="h-4 w-4" /> Leave Study Circle
        </>
      )}
    </button>
  )
}
