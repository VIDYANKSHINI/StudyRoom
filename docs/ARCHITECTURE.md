# StudyRoom Architecture Guide

This document gives open-source contributors a quick technical overview of how **StudyRoom** is structured across Next.js 16 and Supabase.

---

## 1. Request Lifecycle & Session Protection

- **`src/proxy.ts`:** Uses Next.js 16's `proxy` convention to call `updateSession()` from `src/lib/supabase/middleware.ts`, refreshing Supabase Auth cookies on incoming requests and redirecting unauthenticated users away from protected workspace routes (`/dashboard`, `/goals`, `/study-room`, `/study-circle`, `/history`, `/analytics`, `/settings`, `/profile`, `/group`) to `/login`.
- **Route Groups:**
  - `src/app/(auth)/` — Public authentication UI (`login`, `signup`, `forgot-password`, `reset-password`).
  - `src/app/(dashboard)/` — Protected routes wrapped in a shared layout (`src/app/(dashboard)/layout.tsx`) that verifies user authentication and active group membership in `group_members`.
  - `src/app/group/` — Onboarding and group-switching workspace.

---

## 2. Server Actions vs. Client Realtime

- **Mutations (`src/actions/`):** All state-changing operations (`auth.ts`, `groups.ts`, `sessions.ts`, `tasks.ts`, `meet.ts`) run as Next.js Server Actions using the SSR Supabase client (`src/lib/supabase/server.ts`) and Zod schemas (`src/lib/validations/index.ts`).
- **Live Sync (`src/hooks/use-realtime.ts`):** Client views subscribe to Supabase Realtime `postgres_changes` events scoped to `group_id` on `tasks`, `study_sessions`, `study_events`, and `groups`, triggering `router.refresh()` when any group member updates state.
- **Database-Verified Timers (`src/hooks/use-study-timer.ts`):** Focus timer durations are computed from PostgreSQL `started_at` timestamps via `start_study_session`, `pause_study_session`, `resume_study_session`, and `end_study_session` RPCs (`supabase/migrations/003_functions.sql`).

---

## 3. Supabase Schema & Query Conventions

- **Tables (`supabase/migrations/001_initial_schema.sql`):**
  - `profiles` — Public user profile details (`id`, `full_name`, `avatar_url`, `timezone`).
  - `groups` — Study groups (`id`, `name`, `invite_code`, `created_by`, `meet_url`, `max_members`).
  - `group_members` — Membership join table (`group_id`, `user_id`, `role`).
  - `daily_goals` & `tasks` — Date-scoped academic milestones (`target_date`, `priority`, `is_completed`).
  - `study_sessions` & `study_events` — Timestamped focus blocks and real-time activity feed logs.
- **Important Query Rule (Avoiding `PGRST200`):**
  `tasks.user_id`, `group_members.user_id`, and `study_events.user_id` reference `auth.users(id)` rather than `public.profiles(id)` directly. Never use PostgREST nested embeds like `.select('*, profiles(...)')` on those tables. Instead, select rows directly and batch-fetch matching profiles with `.from('profiles').select('*').in('id', userIds)`.

---

## 4. UI & Design System

- Styled with **Tailwind CSS v4** (`src/app/globals.css`) and **shadcn/ui** (`@base-ui/react`) in a **Neo-Brutalist Paperfolio** visual system (`2px` `#18181B` borders, hard offset shadows, pastel status badges).
- Health check probe available at `GET /api/health` (`src/app/api/health/route.ts`).
