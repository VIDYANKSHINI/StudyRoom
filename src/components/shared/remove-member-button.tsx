'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { removeMember } from '@/actions/groups'
import { UserMinus, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface RemoveMemberButtonProps {
  memberUserId: string
  memberName: string
}

export function RemoveMemberButton({ memberUserId, memberName }: RemoveMemberButtonProps) {
  const router = useRouter()
  const [isRemoving, setIsRemoving] = useState(false)

  const handleRemove = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const confirmed = window.confirm(`Are you sure you want to remove ${memberName} from this circle?`)
    if (!confirmed) return

    try {
      setIsRemoving(true)
      const res = await removeMember(memberUserId)
      if (res.success) {
        toast.success(`${memberName} has been removed from the circle`)
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to remove member')
      }
    } catch {
      toast.error('Network error removing member')
    } finally {
      setIsRemoving(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleRemove}
      disabled={isRemoving}
      title={`Remove ${memberName} from circle`}
      className="paper-btn px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-900 border border-zinc-900 rounded-lg text-[11px] font-black flex items-center gap-1 shadow-[2px_2px_0px_#18181B] transition-all"
    >
      {isRemoving ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <UserMinus className="h-3 w-3" />
      )}
      Remove
    </button>
  )
}

