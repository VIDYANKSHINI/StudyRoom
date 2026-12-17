# StudyRoom — Docker & DevOps Implementation Guide

This guide walks through everything needed to containerize **StudyRoom** (Next.js 16 + Supabase) with Docker, automate quality checks and image builds via CI/CD, and deploy the container cleanly to production.

---

## 1. Architecture Overview

```text
Developer Push (GitHub)
        │
        ▼
CI Pipeline (Typecheck, Lint, Build)
        │
        ▼
Multi-Stage Docker Build (Node 20 Alpine)
        │
        ▼
Container Registry (GHCR / Docker Hub)
        │
        ▼
Production Host (Nginx / Reverse Proxy + HTTPS) ──▶ Supabase Cloud (Auth, DB, Realtime)
```

Because **StudyRoom** uses hosted Supabase for PostgreSQL, Authentication, and Realtime subscriptions, your Docker container only needs to serve the Next.js server efficiently and pass the required Supabase environment variables.

---

## 2. Step 1 — Enable Standalone Output in Next.js

In [`next.config.ts`](next.config.ts), add `output: "standalone"` inside `nextConfig`. This bundles only the minimal server runtime files needed in production, shrinking the final Docker image from ~1 GB down to ~150–200 MB.

```ts
const nextConfig: NextConfig = {
  output: "standalone",
  // keep existing images, turbopack, and serverActions config
};
```

Also, update `experimental.serverActions.allowedOrigins` to include your production domain when deploying behind a reverse proxy.

---

## 3. Step 2 — Add `.dockerignore`

Create a `.dockerignore` file in the project root so local dependencies, build caches, and secrets are never copied into the Docker build context:

```text
node_modules
.next
out
.git
.gitignore
.env
.env.local
.env.*.local
npm-debug.log*
*.md
```

---

## 4. Step 3 — Create a Multi-Stage `Dockerfile`

Next.js embeds `NEXT_PUBLIC_*` environment variables at **build time** inside client bundles. Pass them as `ARG` / `ENV` during the builder stage.

Create `Dockerfile` at the root:

```dockerfile
# Stage 1: Install dependencies
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json* ./
RUN npm ci

# Stage 2: Build the Next.js application
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_APP_URL

ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# Stage 3: Minimal production runtime
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
```

---

## 5. Step 4 — Add a Health Check Endpoint

Add a lightweight health endpoint at `src/app/api/health/route.ts` so Docker, Kubernetes, or load balancers can verify the container is alive:

```ts
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ status: "ok", app: "studyroom" }, { status: 200 });
}
```

---

## 6. Step 5 — Local Container Orchestration (`docker-compose.yml`)

Use Docker Compose to test your production image locally or deploy on a VPS alongside an Nginx reverse proxy:

```yaml
services:
  studyroom:
    build:
      context: .
      dockerfile: Dockerfile
      args:
        NEXT_PUBLIC_SUPABASE_URL: ${NEXT_PUBLIC_SUPABASE_URL}
        NEXT_PUBLIC_SUPABASE_ANON_KEY: ${NEXT_PUBLIC_SUPABASE_ANON_KEY}
        NEXT_PUBLIC_APP_URL: ${NEXT_PUBLIC_APP_URL}
    container_name: studyroom-web
    restart: unless-stopped
    ports:
      - "3000:3000"
    env_file:
      - .env.local
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:3000/api/health"]
      interval: 30s
      timeout: 5s
      retries: 3
```

Run locally with:

```bash
docker compose up --build -d
docker compose logs -f studyroom
```

---

## 7. Step 6 — GitHub Actions CI/CD Pipeline

Create `.github/workflows/devops.yml` to automatically run TypeScript checks, lint, build verification, and push tagged Docker images to GitHub Container Registry (`ghcr.io`) whenever code lands on `main`:

```yaml
name: StudyRoom CI/CD

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npx tsc --noEmit
      - run: npm run lint

  docker-publish:
    needs: verify
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v4
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v6
        with:
          context: .
          push: true
          tags: ghcr.io/${{ github.repository_owner }}/studyroom:latest
          build-args: |
            NEXT_PUBLIC_SUPABASE_URL=${{ secrets.NEXT_PUBLIC_SUPABASE_URL }}
            NEXT_PUBLIC_SUPABASE_ANON_KEY=${{ secrets.NEXT_PUBLIC_SUPABASE_ANON_KEY }}
            NEXT_PUBLIC_APP_URL=${{ secrets.NEXT_PUBLIC_APP_URL }}
```

### Required GitHub Repository Secrets
Navigate to **GitHub Repo -> Settings -> Secrets and variables -> Actions** and add:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_APP_URL`

---

## 8. Step 7 — Production Hosting & Operations Checklist

1. **Reverse Proxy & TLS (VPS / EC2 / DigitalOcean):**
   - Put **Nginx** or **Caddy** in front of port `3000` with automatic Let's Encrypt HTTPS certificates.
   - Forward `X-Forwarded-Host` and `X-Forwarded-Proto` headers so Next.js Server Actions and Supabase OAuth redirects work over HTTPS.
2. **Supabase Auth Redirect URLs:**
   - Add your live HTTPS domain (`https://your-domain.com/auth/callback`) inside **Supabase Dashboard -> Authentication -> URL Configuration**.
3. **Database Migrations in CI/CD (Optional):**
   - Use Supabase CLI (`supabase db push`) with `SUPABASE_ACCESS_TOKEN` in a migration job if you want `supabase/migrations/*.sql` applied automatically on deploy.
4. **Zero-Downtime Updates & Monitoring:**
   - Use Watchtower or an SSH deploy step in GitHub Actions (`docker compose pull && docker compose up -d`).
   - Monitor container health via `docker ps`, `docker stats`, and `/api/health`.
