'use client'

import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { taskSchema, TaskFormData } from '@/lib/validations'
import { createTask, updateTask } from '@/actions/tasks'
import { Task } from '@/types/database.types'
import { getTodayDate } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface TaskFormDialogProps {
  open: boolean
  onClose: () => void
  onSuccess?: () => void
  initialTask?: Task | null
  defaultDate?: string
}

export function TaskFormDialog({
  open,
  onClose,
  onSuccess,
  initialTask,
  defaultDate,
}: TaskFormDialogProps) {
  const isEditing = !!initialTask

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormData>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      subject: '',
      priority: 'medium',
      estimated_minutes: undefined,
      target_date: defaultDate || getTodayDate(),
    },
  })

  const priorityValue = useWatch({ control, name: 'priority' })

  useEffect(() => {
    if (initialTask) {
      reset({
        title: initialTask.title,
        description: initialTask.description || '',
        subject: initialTask.subject || '',
        priority: initialTask.priority,
        estimated_minutes: initialTask.estimated_minutes || undefined,
        target_date: initialTask.target_date || defaultDate || getTodayDate(),
      })
    } else {
      reset({
        title: '',
        description: '',
        subject: '',
        priority: 'medium',
        estimated_minutes: undefined,
        target_date: defaultDate || getTodayDate(),
      })
    }
  }, [initialTask, defaultDate, reset, open])

  const onSubmit = async (data: TaskFormData) => {
    const formData = new FormData()
    formData.append('title', data.title)
    if (data.description) formData.append('description', data.description)
    if (data.subject) formData.append('subject', data.subject)
    formData.append('priority', data.priority)
    if (data.estimated_minutes) formData.append('estimated_minutes', String(data.estimated_minutes))
    if (data.target_date) formData.append('target_date', data.target_date)

    if (isEditing && initialTask) {
      const res = await updateTask(initialTask.id, formData)
      if (res.success) {
        toast.success('Task goal updated!')
        onClose()
        onSuccess?.()
      } else {
        toast.error(res.error || 'Failed to update task')
      }
    } else {
      const res = await createTask(formData)
      if (res.success) {
        toast.success('New daily goal added!')
        onClose()
        onSuccess?.()
      } else {
        toast.error(res.error || 'Failed to add task')
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-[480px] paper-box p-6 bg-white border-2 border-zinc-900 shadow-[6px_6px_0px_#18181B]">
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-zinc-900">
            {isEditing ? 'Edit Academic Goal' : 'Add Daily Study Goal'}
          </DialogTitle>
          <DialogDescription className="text-xs font-semibold text-zinc-600">
            {isEditing
              ? 'Update the details of your study target.'
              : 'Add an academic target for today. Your study circle will see your goals!'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="task_title" className="text-xs font-bold uppercase text-zinc-900">
              Goal / Task Title *
            </Label>
            <Input
              id="task_title"
              placeholder="e.g. Complete 3 ML coding problems"
              {...register('title')}
              className="border-2 border-zinc-900 rounded-xl font-medium"
            />
            {errors.title && (
              <p className="text-xs font-bold text-rose-600">{errors.title.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="task_subject" className="text-xs font-bold uppercase text-zinc-900">
                Subject / Course
              </Label>
              <Input
                id="task_subject"
                placeholder="e.g. Machine Learning"
                {...register('subject')}
                className="border-2 border-zinc-900 rounded-xl font-medium"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase text-zinc-900">Priority</Label>
              <Select
                value={priorityValue}
                onValueChange={(val) => {
                  if (val) setValue('priority', val as 'low' | 'medium' | 'high')
                }}
              >
                <SelectTrigger className="border-2 border-zinc-900 rounded-xl font-bold">
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent className="paper-box border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B]">
                  <SelectItem value="low" className="font-bold text-xs">Low Priority</SelectItem>
                  <SelectItem value="medium" className="font-bold text-xs">Medium Priority</SelectItem>
                  <SelectItem value="high" className="font-bold text-xs">High Priority</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="task_minutes" className="text-xs font-bold uppercase text-zinc-900">
                Est. Duration (minutes)
              </Label>
              <Input
                id="task_minutes"
                type="number"
                min="5"
                step="5"
                placeholder="e.g. 60"
                {...register('estimated_minutes', { valueAsNumber: true })}
                className="border-2 border-zinc-900 rounded-xl font-medium"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task_date" className="text-xs font-bold uppercase text-zinc-900">
                Target Date
              </Label>
              <Input
                id="task_date"
                type="date"
                {...register('target_date')}
                className="border-2 border-zinc-900 rounded-xl font-medium"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task_desc" className="text-xs font-bold uppercase text-zinc-900">
              Description / Notes (Optional)
            </Label>
            <Textarea
              id="task_desc"
              rows={3}
              placeholder="Key concepts to cover, chapter references, problem numbers..."
              {...register('description')}
              className="border-2 border-zinc-900 rounded-xl font-medium"
            />
          </div>

          <DialogFooter className="pt-2 gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="paper-btn px-4 py-2 bg-white hover:bg-zinc-100 text-zinc-900 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="paper-btn px-5 py-2 bg-purple-500 hover:bg-purple-600 text-white text-xs font-black flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                </>
              ) : isEditing ? (
                'Save Changes'
              ) : (
                'Add Goal'
              )}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
