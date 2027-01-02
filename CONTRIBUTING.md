# Contributing to StudyRoom

Thank you for your interest in contributing to **StudyRoom**! This guide outlines everything you need to go from finding an issue to getting your Pull Request merged smoothly.

---

## Ways to Contribute

- **Bug Fixes:** Pick up open bug reports or report reproducible issues using our Bug Report template.
- **Features & UI Enhancements:** Propose or claim feature requests while matching our **Neo-Brutalist Paperfolio** design language (`2px solid #18181B` borders + offset shadows).
- **Documentation & Tests:** Improve [`README.md`](./README.md), [`guide.md`](./guide.md), [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md), or add automated test coverage.
- **First-Time Contributors (SWoC 2027):** Look for issues labeled **`SWoC27`**, **`easy`**, **`medium`**, **`hard`**, or **`good first issue`**. Comment your implementation plan on an issue and wait for `@VIDYANKSHINI` to assign it to you before opening a PR so two contributors don't duplicate effort.

---

## Local Development Setup

1. **Fork** this repository (`https://github.com/VIDYANKSHINI/StudyRoom.git`) and clone your fork:

   ```bash
   git clone https://github.com/<your-github-username>/StudyRoom.git
   cd StudyRoom
   npm install
   ```

2. **Add Upstream Remote:**

   ```bash
   git remote add upstream https://github.com/VIDYANKSHINI/StudyRoom.git
   ```

3. **Set Up Supabase Locally / Cloud:**
   - Create a free development project on [Supabase](https://supabase.com).
   - Run [`supabase/setup_complete.sql`](./supabase/setup_complete.sql) in the SQL Editor, plus [`006_allow_more_members_and_kick.sql`](./supabase/migrations/006_allow_more_members_and_kick.sql) and [`007_allow_circle_switching.sql`](./supabase/migrations/007_allow_circle_switching.sql) if applicable.
   - Add `http://localhost:3000/auth/callback` and `http://localhost:3000/reset-password` to **Authentication -> URL Configuration**.

4. **Configure `.env.local`:**

   ```bash
   cp .env.example .env.local
   ```

   Fill in your own Supabase dev URL and anon key (never commit `.env.local`).

5. **Run Dev Server:**

   ```bash
   npm run dev
   ```

---

## Branch & Commit Conventions

Create a focused branch from an up-to-date `main` branch:

- `feat/<short-description>` — new features or UI enhancements
- `fix/<short-description>` — bug fixes
- `docs/<short-description>` — documentation improvements
- `refactor/<short-description>` — code cleanup without behavior change
- `chore/<short-description>` — tooling, dependencies, or CI updates

Use **Conventional Commits**:

```text
feat(goals): add priority filter chips on daily goals board
fix(auth): preserve redirect target on session refresh
docs(readme): clarify local Supabase migration order
```

---

## Codebase Rules & Pitfalls to Watch

1. **Avoid PostgREST Embedded Joins on `profiles`:**
   `tasks`, `group_members`, and `study_events` reference `auth.users(id)` rather than `public.profiles(id)` directly. Always fetch rows separately and batch-map `profiles` using `.in('id', userIds)`.
2. **Strict TypeScript:** Avoid `any`; run `npm run typecheck` before pushing.
3. **Database Migrations:** Any schema, RLS, or RPC change must live in a numbered SQL file under `supabase/migrations/` and stay consistent with [`supabase/setup_complete.sql`](./supabase/setup_complete.sql).
4. **Navigation:** Prefer Next.js `useRouter()` (`router.push()` + `router.refresh()`) instead of `window.location.href` for internal routes.

---

## Pre-PR Verification Checklist

Before opening a Pull Request, verify all checks pass locally:

```bash
npm run lint
npm run typecheck
npm run build
```

Then fill out the Pull Request template completely, link the related issue (`Closes #<issue-number>`), and attach screenshots for any UI changes.
