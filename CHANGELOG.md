# Changelog

All notable changes to **StudyRoom** will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Added
- Open-source contributor infrastructure: `LICENSE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.editorconfig`, `.nvmrc`.
- GitHub Issue templates (`.github/ISSUE_TEMPLATE/`), Pull Request template, `CODEOWNERS`, Dependabot configuration, and GitHub Actions CI workflow.
- Container & uptime health endpoint at `GET /api/health`.
- Technical contributor architecture reference in `docs/ARCHITECTURE.md`.
- Docker & CI/CD deployment guide in `guide.md`.

### Changed
- Rebranded application UI, metadata, and docs from `ThreeFold` to `StudyRoom`.
- Updated product copy across landing, onboarding, dashboard, study room, goals, and analytics from 3-member limits to flexible **group of friends**.
- Cleaned up TypeScript types and ESLint rules across Server Actions, hooks, and App Router pages.

---

## [0.1.0] - 2026-11-07

### Added
- **Authentication:** Supabase email/password signup, login, forgot/reset password, and callback route.
- **Study Groups:** Invite-code-based group creation, joining, group switching, leaving (with automatic owner transfer), and admin member removal.
- **Focus Timer & Study Room:** Database-timestamped `Start`, `Pause`, `Resume`, and `End` session RPCs plus shared Google Meet URL sync.
- **Daily Academic Goals:** Task CRUD with subjects, priority levels (`low`, `medium`, `high`), date filtering, and friend filtering.
- **Realtime & Analytics:** Supabase Realtime subscriptions, live activity feed, monthly history calendar, and Recharts visualizations.
