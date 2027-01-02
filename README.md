# StudyRoom

**Collaborative study accountability workspace for groups of friends.** Track database-verified study sessions, share daily academic goals, sync on Google Meet, and view group progress in real time.

---

## Badges

![Next.js](https://img.shields.io/badge/Next.js-16.4.5-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19.3.0-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_Realtime-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Version](https://img.shields.io/badge/Version-0.1.0-7C3AED?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-FACC15?style=for-the-badge)
[![CI](https://img.shields.io/github/actions/workflow/status/VIDYANKSHINI/StudyRoom/ci.yml?branch=main&style=for-the-badge&label=CI)](https://github.com/VIDYANKSHINI/StudyRoom/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://threefold-gilt.vercel.app/)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-10B981?style=for-the-badge)

---

## Live Demo & App Preview

- **Live App:** [https://threefold-gilt.vercel.app/](https://threefold-gilt.vercel.app/)

| View | Route | What You Can Try |
| :--- | :--- | :--- |
| Landing Page | [`/`](https://threefold-gilt.vercel.app/) | Overview of StudyRoom features and onboarding flow |
| Group Setup | [`/group`](https://threefold-gilt.vercel.app/group) | Create a study group or join/switch via an 8-character invite code |
| Group Dashboard | [`/dashboard`](https://threefold-gilt.vercel.app/dashboard) | Live presence cards, combined study hours, daily targets & activity feed |
| Study Room & Timer | [`/study-room`](https://threefold-gilt.vercel.app/study-room) | Database-synced focus timer (`Start`, `Pause`, `Resume`, `End`) & Google Meet link |
| Daily Academic Goals | [`/goals`](https://threefold-gilt.vercel.app/goals) | Date-filtered tasks with subjects, priorities, and friend filters |
| History & Analytics | [`/history`](https://threefold-gilt.vercel.app/history) / [`/analytics`](https://threefold-gilt.vercel.app/analytics) | Monthly activity calendar and Recharts study duration & task charts |

> *Visual walkthrough GIFs and screenshots can be added under `docs/` as UI enhancements are contributed.*

---

## Features

- **Authentication & Profile Management:** Email/password signup, login, forgot/reset password flows, auth callback exchange, and user timezone/name editing backed by Supabase Auth and Zod validation.
- **Flexible Friend Groups & Membership Controls:** Create a study group with an auto-generated 8-character invite code, join or switch directly to another group, leave a group anytime (automatically transferring admin ownership if the creator leaves), and allow group creators to remove members.
- **Server-Verified Focus Timers:** `Start`, `Pause`, `Resume`, and `End` session controls powered by PostgreSQL RPC functions and database timestamps (`started_at`, `ended_at`, `duration_seconds`) so page reloads never lose active study time.
- **Shared Academic Daily Goals:** Create, edit, delete, and toggle daily tasks with subjects, estimated minutes, target dates, `low`/`medium`/`high` priorities, completion rate progress, and friend/status filters.
- **Study Room & Google Meet Sync:** Shared Google Meet URL validation (`https://meet.google.com/xxx-yyyy-zzz`), one-click copy/join actions, live member presence cards, and a real-time group activity log.
- **Real-Time Group Sync:** Live UI refreshes powered by Supabase Realtime (`postgres_changes`) subscriptions on `tasks`, `study_sessions`, `study_events`, and `groups`.
- **History Archive & Analytics:** Monthly calendar view with daily activity indicators, Today vs. Yesterday member summaries, and Recharts visualizations for study hours and task completion breakdown.
- **Neo-Brutalist Paperfolio Design:** High-contrast `2px` solid borders, offset shadows, pastel status badges, and responsive desktop sidebar + mobile navigation.

---

## Tech Stack

- **Frontend:**
  - [Next.js 16.4.5](https://nextjs.org/) (App Router, Turbopack, Server Actions, `src/proxy.ts` session proxy)
  - [React 19.3.0](https://react.dev/) & TypeScript 5 (`strict: true`)
  - [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/postcss`, `@tailwindcss/turbopack`, `tw-animate-css`)
  - [shadcn/ui](https://ui.shadcn.com/) (`@base-ui/react`, `class-variance-authority`, `clsx`, `tailwind-merge`)
  - [Lucide React](https://lucide.dev/), [Recharts](https://recharts.org/), [Sonner](https://sonner.emilkowal.ski/), `date-fns`, Geist & Geist Mono (`next/font/google`)
- **Forms & Validation:**
  - React Hook Form (`react-hook-form`), `@hookform/resolvers`, Zod (`zod` v4)
- **Backend & Database:**
  - Supabase (`@supabase/ssr`, `@supabase/supabase-js`)
  - PostgreSQL with Row Level Security (RLS), `SECURITY DEFINER` RPC functions, and Realtime replication
- **Code Quality & DevOps Tools:**
  - ESLint 9 (`eslint-config-next/core-web-vitals`, `eslint-config-next/typescript`)
  - TypeScript Compiler (`tsc --noEmit`)
  - Docker & CI/CD setup documented in [`guide.md`](./guide.md)

---

## Prerequisites

- **Node.js:** `v20+` (compatible with `@types/node: ^20` and Next.js 16)
- **npm:** `v10+` (uses `package-lock.json`)
- **Supabase Project:** Active project with PostgreSQL, Email Auth, and Realtime enabled
- **Git:** For cloning and version control
- **Docker & Docker Compose** *(optional)*: Only needed if containerizing via [`guide.md`](./guide.md)

---

## Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/VIDYANKSHINI/StudyRoom.git
cd StudyRoom
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Supabase Database

1. Open your **Supabase Dashboard -> SQL Editor**.
2. Run [`supabase/setup_complete.sql`](./supabase/setup_complete.sql) to create tables, indexes, RLS policies, RPC functions, and Realtime publications.
3. Ensure the latest migrations ([`006_allow_more_members_and_kick.sql`](./supabase/migrations/006_allow_more_members_and_kick.sql) and [`007_allow_circle_switching.sql`](./supabase/migrations/007_allow_circle_switching.sql)) are applied if upgrading an existing database.
4. In **Authentication -> URL Configuration**, add `http://localhost:3000/auth/callback` and `http://localhost:3000/reset-password` to your Redirect URLs.

### 4. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase project values:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Server-side only (never expose via NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Usage & Commands

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Next.js Turbopack development server on `http://localhost:3000` |
| `npm run build` | Compiles the optimized production build via `next build` |
| `npm run start` | Runs the production Next.js server on port `3000` (requires `npm run build` first) |
| `npm run lint` | Runs ESLint across the repository (`eslint`) |
| `npm run typecheck` | Runs strict TypeScript type-checking (`tsc --noEmit`) |

### Typical Application Workflow

1. Sign up at `/signup` or log in at `/login` (email/password or password reset via `/forgot-password`).
2. Create a new study group or join/switch to a friend's group using an 8-character invite code at `/group`.
3. Add daily targets with subject tags and priority levels on `/goals` or directly from `/dashboard`.
4. Open `/study-room` to start, pause, resume, or end database-backed focus sessions and attach a shared Google Meet link.
5. Inspect past study days on `/history`, view group charts on `/analytics`, manage roster/membership on `/study-circle` or `/settings`, and update your profile at `/profile`.

---

## Project Folder Structure

```text
studyroom/
├── .editorconfig                                 # Consistent editor formatting rules
├── .env.example                                  # Environment variable template
├── .nvmrc                                        # Pinned Node.js runtime version (20)
├── .github/                                      # Issue/PR templates, CI workflow, CODEOWNERS & Dependabot
├── CHANGELOG.md                                  # Versioned release & feature history
├── CODE_OF_CONDUCT.md                            # Community behavior & collaboration standards
├── CONTRIBUTING.md                               # Fork, setup, branch & PR guidelines for contributors
├── LICENSE                                       # MIT License
├── SECURITY.md                                   # Security architecture & vulnerability reporting policy
├── components.json                               # shadcn/ui configuration (base-nova)
├── docs/
│   └── ARCHITECTURE.md                           # Technical architecture & Supabase query guide
├── eslint.config.mjs                             # ESLint 9 flat config (Next.js + TS)
├── guide.md                                      # Docker & CI/CD DevOps implementation guide
├── next.config.ts                                # Next.js config (Turbopack, image domains, Server Actions)
├── package.json                                  # Dependencies and npm scripts
├── postcss.config.mjs                            # Tailwind CSS v4 PostCSS plugin config
├── tsconfig.json                                 # Strict TypeScript compiler config
├── public/                                       # Static SVG assets
├── src/
│   ├── proxy.ts                                  # Next.js 16 proxy middleware for auth/session refresh
│   ├── actions/                                  # Next.js Server Actions
│   │   ├── analytics.ts                          # Study trends, task analytics, calendar & history queries
│   │   ├── auth.ts                               # Signup, login, logout, password reset, profile updates
│   │   ├── groups.ts                             # Create, join/switch, leave, and remove group members
│   │   ├── helpers.ts                            # Shared auth/group lookup and Zod error helpers
│   │   ├── meet.ts                               # Fetch and update group Google Meet URL
│   │   ├── sessions.ts                           # Start, pause, resume, end, and query study sessions
│   │   └── tasks.ts                              # Daily goals and task CRUD + completion toggles
│   ├── app/
│   │   ├── globals.css                           # Tailwind v4 styles and Paperfolio utilities
│   │   ├── layout.tsx                            # Root layout, Geist fonts, metadata, Sonner toaster
│   │   ├── page.tsx                              # Public landing page
│   │   ├── api/health/route.ts                   # Healthcheck JSON endpoint for Docker/uptime probes
│   │   ├── auth/callback/route.ts                # Supabase OAuth/email code exchange callback
│   │   ├── group/page.tsx                        # Group creation, invite join, and switching flow
│   │   ├── (auth)/                               # Auth pages (login, signup, forgot/reset password)
│   │   └── (dashboard)/                          # Protected workspace routes
│   │       ├── layout.tsx                        # Sidebar + header shell with membership guard
│   │       ├── dashboard/page.tsx                # Group overview, member presence, goals & live feed
│   │       ├── goals/page.tsx                    # Date-filtered daily goals board
│   │       ├── study-room/page.tsx               # Focus timer, Google Meet room, and activity log
│   │       ├── study-circle/page.tsx             # Member roster cards, invite code, leave & kick actions
│   │       ├── history/page.tsx                  # Monthly study calendar and daily breakdown
│   │       ├── analytics/page.tsx                # Study hours & task completion charts
│   │       ├── profile/page.tsx                  # Personal name and timezone settings
│   │       └── settings/page.tsx                 # Group info, invite code, leave group & sign out
│   ├── components/
│   │   ├── analytics/analytics-view.tsx          # Recharts bar charts & member breakdown table
│   │   ├── dashboard/dashboard-view.tsx          # Interactive group dashboard client view
│   │   ├── goals/                                # GoalsView and TaskFormDialog
│   │   ├── history/history-view.tsx              # Interactive calendar and day log inspector
│   │   ├── shared/                               # ActivityFeed, Header, SidebarNav, MemberCard, TaskItem, Leave/Remove buttons
│   │   ├── study-room/                           # StudyRoomView and StudyTimer
│   │   └── ui/                                   # Reusable shadcn/ui primitives
│   ├── hooks/
│   │   ├── use-auth.ts                           # Client auth session & profile listener
│   │   ├── use-realtime.ts                       # Supabase Realtime channel subscriptions
│   │   └── use-study-timer.ts                    # Server-synced focus timer state hook
│   ├── lib/
│   │   ├── supabase/                             # Browser, server, and middleware Supabase clients
│   │   ├── validations/index.ts                  # Zod schemas for auth, groups, tasks, Meet URL, profile
│   │   └── utils.ts                              # Duration, date, initials, invite code, and status helpers
│   └── types/
│       └── database.types.ts                     # Supabase schema and helper TypeScript types
└── supabase/
    ├── setup_complete.sql                        # Full consolidated SQL schema, RLS, RPCs & Realtime setup
    └── migrations/                               # Incremental SQL migrations (001 through 007)
```

---

## Roadmap

- [x] Supabase Auth (signup, login, password reset, SSR proxy session protection)
- [x] Flexible friend groups with invite codes, seamless group switching, leave group, and admin member removal
- [x] Database-timestamped study session timer (`Start`, `Pause`, `Resume`, `End`)
- [x] Daily academic goals with priorities, date filtering, and member filtering
- [x] Shared Google Meet link integration and live group activity feed
- [x] Monthly study history calendar and Recharts group analytics
- [x] GitHub Actions CI workflow (lint, typecheck, build) & `/api/health` endpoint
- [ ] Production Docker containerization (`Dockerfile`, `docker-compose.yml`) per [`guide.md`](./guide.md)
- [ ] Automated unit and end-to-end test suite (Vitest / Playwright)
- [ ] Daily study streak badges and exportable weekly PDF/CSV summaries

---

## Contributing

Contributions are welcome! Please read [`CONTRIBUTING.md`](./CONTRIBUTING.md), [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md), and [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) before starting.

1. **Fork** the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. **Verify** locally (`npm run lint`, `npm run typecheck`, `npm run build`).
3. **Open a Pull Request** using our PR template and link the issue (`Closes #...`).

For security issues, please follow [`SECURITY.md`](./SECURITY.md). Release notes are tracked in [`CHANGELOG.md`](./CHANGELOG.md).

---

## License

This project is licensed under the **MIT License** — see [`LICENSE`](./LICENSE) for details.

---

## Contact & Author

- **Author:** Vidyankshini Vibhute
- **GitHub:** [@VIDYANKSHINI](https://github.com/VIDYANKSHINI)
- **Email:** [vibhutevidyankshini8@gmail.com](mailto:vibhutevidyankshini8@gmail.com)
