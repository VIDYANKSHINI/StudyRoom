# ThreeFold 📐

> **Private Academic Accountability Circle for Exactly Three Friends.**  
> Different colleges. Different syllabuses. Different schedules. Zero excuses.

Built with **Next.js 16 (App Router + Turbopack)**, **Supabase (PostgreSQL + RLS + Realtime)**, and **Tailwind CSS v4** styled in a bold **Paperfolio (Neo-Brutalist / Paper-Cut)** design system.

---

## ✨ Features

- **🔒 Strict 3-Member Circles**: Enforced at the PostgreSQL database level with unique constraints. A circle cannot exceed 3 members, keeping accountability tight and intimate.
- **⏱️ Server-Verified Study Timers**: Timers are backed by database timestamps (`started_at`, `paused_at`, elapsed seconds calculations). Refreshing or closing tabs never alters or loses study progress.
- **👥 Circle-Wide Transparency**: Real-time visibility into all 3 friends' live study status (`Studying Now`, `On Break`, `Done for Today`), daily goals, task progress, and cumulative study hours.
- **🎯 Individual Syllabuses & Goals**: Daily tasks with custom priorities (`High`, `Medium`, `Low`), completion toggling, and progress percentages.
- **📹 Shared Study Room & Google Meet Sync**: One-click Google Meet integration for spontaneous co-working sessions alongside live timers.
- **📊 Analytics & Activity History**: Daily and weekly study duration breakdown charts (powered by Recharts), calendar-based historical archive, and live activity stream.
- **🎨 Neo-Brutalist Paperfolio UI**: Crisp 2px solid borders, brutal hard offset shadows (`4px 4px 0px #18181B`), playful pastel sticker badges, and tactile tactile press states.

---

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack, React 19)
- **Database & Auth**: Supabase (PostgreSQL 15+, Row Level Security, Realtime Replication)
- **Styling**: Tailwind CSS v4, PostCSS, `@tailwindcss/turbopack`
- **Component Primitives**: shadcn/ui (`@base-ui/react`), Lucide React
- **Data Visualizations**: Recharts
- **Validation**: Zod & React Hook Form
- **Typography**: Geist Sans & Geist Mono

---

## 📂 Project Architecture

```
threefold/
├── src/
│   ├── actions/           # Next.js Server Actions (Auth, Groups, Sessions, Tasks, Meet, Analytics)
│   ├── app/
│   │   ├── (auth)/        # Login, Signup, Forgot/Reset Password routes
│   │   ├── (dashboard)/   # Authenticated circle workspace (Goals, Study Room, History, Analytics)
│   │   ├── auth/          # Supabase Auth callback handler
│   │   ├── group/         # Circle onboarding (Create / Join with 6-char code)
│   │   ├── globals.css    # Paperfolio CSS variables & neo-brutalist utility classes
│   │   ├── layout.tsx     # Root layout with Geist font providers and Sonner toaster
│   │   └── page.tsx       # Interactive Paperfolio landing page
│   ├── components/
│   │   ├── dashboard/     # Circle overview and member status dashboard
│   │   ├── goals/         # Task management and daily checklist
│   │   ├── history/       # Date-based study log and calendar archive
│   │   ├── shared/        # Member cards, activity feed, sidebar, header
│   │   ├── study-room/    # Real-time study timer and Google Meet embed
│   │   └── ui/            # Reusable Neo-Brutalist UI components
│   ├── hooks/             # Custom React hooks (useAuth, useRealtime, useStudyTimer)
│   ├── lib/
│   │   ├── supabase/      # Browser, server, and middleware SSR client initializers
│   │   ├── validations/   # Zod validation schemas
│   │   └── utils.ts       # Formatters, date math, and duration helpers
│   ├── proxy.ts           # Next.js 16 proxy convention for session refreshing & route protection
│   └── types/             # Generated Supabase database TypeScript definitions
└── supabase/
    ├── migrations/        # Modular PostgreSQL schema, RLS, RPCs, and Realtime scripts
    └── setup_complete.sql # Consolidated setup script ready for the Supabase SQL Editor
```

---

## 🚀 Getting Started

### 1. Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project

### 2. Clone Repository

```bash
git clone https://github.com/VIDYANKSHINI/ThreeFold.git
cd ThreeFold
npm install
```

### 3. Database Setup

1. Open your Supabase Dashboard -> **SQL Editor**.
2. Run the script found at `supabase/setup_complete.sql`.
3. In **Authentication -> URL Configuration**, ensure `http://localhost:3000/auth/callback` is added to your Redirect URLs.

### 4. Environment Variables

Create a `.env.local` file based on `.env.example`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5. Run Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to view your application.

---

## 🔒 Security & Privacy

- **Row Level Security (RLS)** is strictly active on all tables.
- Circle members can only view data from their own designated 3-member group.
- All session operations run through atomic security-definer PostgreSQL functions.

---

## 📄 License

MIT © [VIDYANKSHINI](https://github.com/VIDYANKSHINI)
