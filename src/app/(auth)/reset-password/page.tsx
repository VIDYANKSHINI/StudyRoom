'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Loader2, Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { resetPassword } from '@/actions/auth'
import { resetPasswordSchema, type ResetPasswordFormData } from '@/lib/validations'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  })

  async function onSubmit(values: ResetPasswordFormData) {
    setIsLoading(true)
    setServerError(null)
    const formData = new FormData()
    formData.append('password', values.password)
    formData.append('confirm_password', values.confirm_password)
    const result = await resetPassword(formData)
    setIsLoading(false)
    if (!result.success) {
      setServerError(result.error ?? 'Failed to reset password')
      toast.error(result.error ?? 'Failed to reset password')
    } else {
      setSuccess(true)
      toast.success('Password updated successfully!')
      setTimeout(() => router.push('/login'), 2000)
    }
  }

  return (
    <div className="paper-box p-8 bg-white border-2 border-zinc-900 shadow-[6px_6px_0px_#18181B] max-w-md w-full">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-xl bg-purple-500 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center text-white font-black text-base tracking-tight mx-auto mb-3">
          SR
        </div>
        <h1 className="text-2xl font-black tracking-tight text-zinc-900">Set New Password</h1>
        <p className="text-xs font-bold text-zinc-500 mt-1">
          Choose a strong password for your StudyRoom account.
        </p>
      </div>

      {success ? (
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          </div>
          <p className="text-xs font-bold text-zinc-600">
            Password updated! Redirecting to Sign In…
          </p>
          <Link href="/login" className="block">
            <Button variant="outline" className="w-full border-2 border-zinc-900 rounded-xl font-bold shadow-[2px_2px_0px_#18181B]">
              Go to Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError && (
            <div className="p-3 rounded-xl bg-rose-50 border-2 border-rose-500 text-rose-700 text-xs font-bold">
              {serverError}
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-xs font-bold text-zinc-900 uppercase">
              New Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                className="border-2 border-zinc-900 rounded-xl font-medium pr-10 focus-visible:ring-0 focus-visible:border-purple-600"
                {...register('password')}
                aria-invalid={!!errors.password}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-900"
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs font-bold text-rose-600">{errors.password.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm_password" className="text-xs font-bold text-zinc-900 uppercase">
              Confirm New Password
            </Label>
            <div className="relative">
              <Input
                id="confirm_password"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repeat your password"
                className="border-2 border-zinc-900 rounded-xl font-medium pr-10 focus-visible:ring-0 focus-visible:border-purple-600"
                {...register('confirm_password')}
                aria-invalid={!!errors.confirm_password}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-900"
                onClick={() => setShowConfirm((v) => !v)}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.confirm_password && (
              <p className="text-xs font-bold text-rose-600">{errors.confirm_password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="paper-btn w-full h-12 bg-purple-500 text-white hover:bg-purple-600 text-sm font-black flex items-center justify-center gap-2 shadow-[3px_3px_0px_#18181B]"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Updating…
              </>
            ) : (
              'Update Password'
            )}
          </button>
        </form>
      )}
    </div>
  )
}
