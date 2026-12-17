'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Loader2, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { forgotPassword } from '@/actions/auth'
import { forgotPasswordSchema, type ForgotPasswordFormData } from '@/lib/validations'

export default function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  })

  async function onSubmit(values: ForgotPasswordFormData) {
    setIsLoading(true)
    setServerError(null)
    const formData = new FormData()
    formData.append('email', values.email)
    const result = await forgotPassword(formData)
    setIsLoading(false)
    if (!result.success) {
      setServerError(result.error ?? 'Something went wrong')
      toast.error(result.error ?? 'Something went wrong')
    } else {
      setSent(true)
      toast.success('Reset link sent! Check your email.')
    }
  }

  return (
    <div className="paper-box p-8 bg-white border-2 border-zinc-900 shadow-[6px_6px_0px_#18181B] max-w-md w-full">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-xl bg-purple-500 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center text-white font-black text-base tracking-tight mx-auto mb-3">
          SR
        </div>
        <h1 className="text-2xl font-black tracking-tight text-zinc-900">Forgot your password?</h1>
        <p className="text-xs font-bold text-zinc-500 mt-1">
          Enter your StudyRoom email and we&apos;ll send you a reset link.
        </p>
      </div>

      {sent ? (
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-purple-100 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center mx-auto">
            <Mail className="w-8 h-8 text-purple-600" />
          </div>
          <p className="text-xs font-medium text-zinc-600 leading-relaxed">
            If an account exists for that email, you&apos;ll receive a password reset link
            shortly.
          </p>
          <Link href="/login" className="block">
            <Button variant="outline" className="w-full border-2 border-zinc-900 rounded-xl font-bold shadow-[2px_2px_0px_#18181B]">
              Back to Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {serverError && (
              <div className="p-3 rounded-xl bg-rose-50 border-2 border-rose-500 text-rose-700 text-xs font-bold">
                {serverError}
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-bold text-zinc-900 uppercase">
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@college.edu"
                {...register('email')}
                aria-invalid={!!errors.email}
                className="border-2 border-zinc-900 rounded-xl font-medium focus-visible:ring-0 focus-visible:border-purple-600"
              />
              {errors.email && (
                <p className="text-xs font-bold text-rose-600">{errors.email.message}</p>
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
                  Sending…
                </>
              ) : (
                'Send Reset Link'
              )}
            </button>
          </form>
          <div className="text-center mt-6 pt-4 border-t-2 border-zinc-900/10">
            <p className="text-xs font-bold text-zinc-600">
              Remember your password?{' '}
              <Link href="/login" className="text-purple-700 underline font-black hover:text-purple-900">
                Sign In
              </Link>
            </p>
          </div>
        </>
      )}
    </div>
  )
}
