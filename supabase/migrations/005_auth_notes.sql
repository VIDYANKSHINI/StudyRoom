-- ============================================================
-- ThreeFold - Auth Callback Route Handler
-- ============================================================
-- This handles the OAuth/email verification callback from Supabase

-- For next.js route handler, see src/app/auth/callback/route.ts
-- This SQL file is a placeholder for reference.
-- The actual callback is handled in the Next.js app.

-- Make sure email_confirmed_at is properly handled:
-- If email verification is disabled in Supabase Auth settings,
-- users can log in immediately after signup.
-- If enabled, they need to confirm via email link first.

-- Recommended Supabase Auth settings for ThreeFold:
-- 1. Enable Email provider
-- 2. Disable "Confirm email" for development (enable for production)
-- 3. Set Site URL to your Vercel URL in production
-- 4. Add localhost:3000 as Additional Redirect URL for development

