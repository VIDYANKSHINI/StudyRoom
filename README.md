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

---

## Demo & Screenshots

- **Live Demo:** `[Add Live Deployment URL here]`
- **Walkthrough GIF:** `![StudyRoom Demo](./docs/demo.gif)`

| View | Screenshot Placeholder |
| :--- | :--- |
| Landing Page (`/`) | `![Landing Page](./docs/screenshots/landing.png)` |
| Group Dashboard (`/dashboard`) | `![Group Dashboard](./docs/screenshots/dashboard.png)` |
| Study Room & Timer (`/study-room`) | `![Study Room](./docs/screenshots/study-room.png)` |
| Daily Academic Goals (`/goals`) | `![Daily Goals](./docs/screenshots/goals.png)` |
| History & Analytics (`/history`, `/analytics`) | `![Analytics](./docs/screenshots/analytics.png)` |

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
