-- ============================================================
-- ThreeFold - Supabase Realtime Configuration
-- ============================================================

-- Enable realtime for the tables that need live updates
-- Run this in Supabase SQL editor or add to supabase_realtime publication

BEGIN;

-- Enable publication for realtime
DROP PUBLICATION IF EXISTS supabase_realtime;
CREATE PUBLICATION supabase_realtime FOR TABLE
  public.tasks,
  public.study_sessions,
  public.study_events,
  public.groups,
  public.profiles,
  public.daily_summaries;

COMMIT;

