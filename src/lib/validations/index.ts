import { z } from 'zod'

export const signupSchema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirm_password: z.string(),
}).refine(data => data.password === data.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
})

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
})

export const resetPasswordSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirm_password: z.string(),
}).refine(data => data.password === data.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
})

export const createGroupSchema = z.object({
  name: z.string().min(2, 'Group name must be at least 2 characters').max(100),
})

export const joinGroupSchema = z.object({
  invite_code: z.string().min(6, 'Invalid invitation code').max(20),
})

export const taskSchema = z.object({
  title: z.string().min(1, 'Task title is required').max(200),
  description: z.string().max(1000).optional(),
  subject: z.string().max(100).optional(),
  priority: z.enum(['low', 'medium', 'high']),
  estimated_minutes: z.number().positive().optional(),
  target_date: z.string().optional(),
})

export const dailyGoalSchema = z.object({
  title: z.string().min(1, 'Goal title is required').max(200),
  description: z.string().max(1000).optional(),
  goal_date: z.string(),
})

export const meetUrlSchema = z.object({
  meet_url: z.string()
    .regex(
      /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/,
      'Must be a valid Google Meet URL (e.g. https://meet.google.com/abc-defg-hij)'
    )
    .optional()
    .or(z.literal('')),
})

export const profileUpdateSchema = z.object({
  full_name: z.string().min(2).max(100).optional(),
  timezone: z.string().optional(),
})

export type SignupFormData = z.infer<typeof signupSchema>
export type LoginFormData = z.infer<typeof loginSchema>
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>
export type CreateGroupFormData = z.infer<typeof createGroupSchema>
export type JoinGroupFormData = z.infer<typeof joinGroupSchema>
export type TaskFormData = z.infer<typeof taskSchema>
export type DailyGoalFormData = z.infer<typeof dailyGoalSchema>
export type MeetUrlFormData = z.infer<typeof meetUrlSchema>
export type ProfileUpdateFormData = z.infer<typeof profileUpdateSchema>

