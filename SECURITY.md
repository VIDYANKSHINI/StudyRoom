# Security Policy

## Supported Versions

Security patches are applied to the active `main` branch (`0.1.x`).

| Version | Supported |
| :--- | :--- |
| `0.1.x` (`main`) | Yes |
| `< 0.1.0` | No |

## Security Architecture

StudyRoom relies on:
- **Supabase Auth & SSR Cookies** (`src/lib/supabase/server.ts`, `src/proxy.ts`)
- **PostgreSQL Row Level Security (RLS)** & `SECURITY DEFINER` RPCs (`supabase/migrations/`)
- **Zod Input Validation** (`src/lib/validations/index.ts`) across all Server Actions (`src/actions/`)

### Contributor Security Rules
- Never commit `.env`, `.env.local`, `SUPABASE_SERVICE_ROLE_KEY`, or real Supabase tokens.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` under `NEXT_PUBLIC_*`.
- Never bypass RLS policies or disable auth checks in Server Actions or `src/proxy.ts`.

## Reporting a Vulnerability

If you discover a security vulnerability (for example: an RLS bypass, authentication flaw, or privilege escalation):

1. **Do not** open a public GitHub Issue with exploit details.
2. Use GitHub's **Private Vulnerability Reporting** (**Security -> Advisories -> Report a vulnerability**) on this repository, or contact the Project Admin directly.
3. Include steps to reproduce, affected file paths, and potential impact.

We aim to acknowledge reports within **48 hours** and coordinate a fix before public disclosure.
