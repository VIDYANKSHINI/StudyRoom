-- ============================================================
-- ThreeFold - Initial Database Schema Migration
-- ============================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- PROFILES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUPS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  max_members INTEGER NOT NULL DEFAULT 100 CHECK (max_members > 0 AND max_members <= 100),
  meet_url TEXT,
  meet_url_updated_by UUID REFERENCES auth.users(id),
  meet_url_updated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUP MEMBERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(group_id, user_id),
  UNIQUE(user_id) -- Each user can only be in one group
);

-- ============================================================
-- DAILY GOALS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.daily_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_date DATE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TASKS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_goal_id UUID REFERENCES public.daily_goals(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  subject TEXT,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  estimated_minutes INTEGER CHECK (estimated_minutes > 0),
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  target_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- STUDY SESSIONS TABLE
-- Each row = one continuous study segment
-- ============================================================
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER CHECK (duration_seconds >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'ended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT no_negative_duration CHECK (
    ended_at IS NULL OR ended_at >= started_at
  )
);

-- Only one active session per user at a time
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_session_per_user
  ON public.study_sessions (user_id)
  WHERE status = 'active';

-- ============================================================
-- STUDY EVENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.study_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.study_sessions(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('study_started', 'study_paused', 'study_resumed', 'study_ended', 'task_completed', 'task_added', 'task_updated', 'meet_updated', 'member_joined')),
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ACTIVITY FEED VIEW (derived from study_events)
-- ============================================================

-- ============================================================
-- DAILY SUMMARIES TABLE (cache/performance)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.daily_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  summary_date DATE NOT NULL,
  total_study_seconds INTEGER NOT NULL DEFAULT 0 CHECK (total_study_seconds >= 0),
  completed_tasks INTEGER NOT NULL DEFAULT 0,
  total_tasks INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(group_id, user_id, summary_date)
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_profiles_id ON public.profiles(id);
CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON public.group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON public.group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_group_id ON public.tasks(group_id);
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON public.tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_target_date ON public.tasks(target_date);
CREATE INDEX IF NOT EXISTS idx_tasks_is_completed ON public.tasks(is_completed);
CREATE INDEX IF NOT EXISTS idx_study_sessions_user_id ON public.study_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_group_id ON public.study_sessions(group_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_started_at ON public.study_sessions(started_at);
CREATE INDEX IF NOT EXISTS idx_study_sessions_status ON public.study_sessions(status);
CREATE INDEX IF NOT EXISTS idx_study_events_group_id ON public.study_events(group_id);
CREATE INDEX IF NOT EXISTS idx_study_events_user_id ON public.study_events(user_id);
CREATE INDEX IF NOT EXISTS idx_study_events_created_at ON public.study_events(created_at);
CREATE INDEX IF NOT EXISTS idx_daily_summaries_date ON public.daily_summaries(summary_date);
CREATE INDEX IF NOT EXISTS idx_daily_summaries_user_group ON public.daily_summaries(user_id, group_id);

-- ============================================================
-- UPDATED_AT TRIGGERS
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER groups_updated_at
  BEFORE UPDATE ON public.groups
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER daily_goals_updated_at
  BEFORE UPDATE ON public.daily_goals
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, timezone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    'Asia/Kolkata'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- ThreeFold - Row Level Security Policies
-- ============================================================

-- ============================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_summaries ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

-- Get the group_id for the current authenticated user
CREATE OR REPLACE FUNCTION public.get_my_group_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT group_id FROM public.group_members WHERE user_id = auth.uid() LIMIT 1;
$$;

-- Check if the current user is a member of a given group
CREATE OR REPLACE FUNCTION public.is_group_member(gid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = gid AND user_id = auth.uid()
  );
$$;

-- ============================================================
-- PROFILES POLICIES
-- ============================================================

-- Users can read profiles of people in their group
CREATE POLICY "profiles_select_group_members"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR id IN (
      SELECT gm.user_id FROM public.group_members gm
      WHERE gm.group_id = public.get_my_group_id()
    )
  );

-- Users can only update their own profile
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Users can insert their own profile (created by trigger, but allow direct too)
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- ============================================================
-- GROUPS POLICIES
-- ============================================================

-- Group members can read their own group
DROP POLICY IF EXISTS "groups_select_members" ON public.groups;
DROP POLICY IF EXISTS "groups_select_authenticated" ON public.groups;
CREATE POLICY "groups_select_authenticated"
  ON public.groups FOR SELECT
  TO authenticated
  USING (true);

-- Only group creator can update group settings
CREATE POLICY "groups_update_creator"
  ON public.groups FOR UPDATE
  TO authenticated
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

-- Authenticated users can insert (create) a group
CREATE POLICY "groups_insert_authenticated"
  ON public.groups FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

-- ============================================================
-- GROUP MEMBERS POLICIES
-- ============================================================

-- Members can see who is in their group
CREATE POLICY "group_members_select_own_group"
  ON public.group_members FOR SELECT
  TO authenticated
  USING (group_id = public.get_my_group_id());

-- Only allow insert through RPC (enforced via function), but allow self-insert
CREATE POLICY "group_members_insert_self"
  ON public.group_members FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- ============================================================
-- DAILY GOALS POLICIES
-- ============================================================

-- All group members can view goals
CREATE POLICY "daily_goals_select_group"
  ON public.daily_goals FOR SELECT
  TO authenticated
  USING (group_id = public.get_my_group_id());

-- Only owner can insert their own goals
CREATE POLICY "daily_goals_insert_own"
  ON public.daily_goals FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND group_id = public.get_my_group_id()
  );

-- Only owner can update their own goals
CREATE POLICY "daily_goals_update_own"
  ON public.daily_goals FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Only owner can delete their own goals
CREATE POLICY "daily_goals_delete_own"
  ON public.daily_goals FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ============================================================
-- TASKS POLICIES
-- ============================================================

-- All group members can view tasks
CREATE POLICY "tasks_select_group"
  ON public.tasks FOR SELECT
  TO authenticated
  USING (group_id = public.get_my_group_id());

-- Only owner can insert tasks
CREATE POLICY "tasks_insert_own"
  ON public.tasks FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND group_id = public.get_my_group_id()
  );

-- Only owner can update their own tasks
CREATE POLICY "tasks_update_own"
  ON public.tasks FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Only owner can delete their own tasks
CREATE POLICY "tasks_delete_own"
  ON public.tasks FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ============================================================
-- STUDY SESSIONS POLICIES
-- ============================================================

-- All group members can view study sessions
CREATE POLICY "study_sessions_select_group"
  ON public.study_sessions FOR SELECT
  TO authenticated
  USING (group_id = public.get_my_group_id());

-- Only owner can insert their own sessions (via RPC preferably)
CREATE POLICY "study_sessions_insert_own"
  ON public.study_sessions FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND group_id = public.get_my_group_id()
  );

-- Only owner can update their own sessions
CREATE POLICY "study_sessions_update_own"
  ON public.study_sessions FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================
-- STUDY EVENTS POLICIES
-- ============================================================

-- All group members can view events
CREATE POLICY "study_events_select_group"
  ON public.study_events FOR SELECT
  TO authenticated
  USING (group_id = public.get_my_group_id());

-- Only the acting user can insert events for themselves
CREATE POLICY "study_events_insert_own"
  ON public.study_events FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND group_id = public.get_my_group_id()
  );

-- ============================================================
-- DAILY SUMMARIES POLICIES
-- ============================================================

-- All group members can view summaries
CREATE POLICY "daily_summaries_select_group"
  ON public.daily_summaries FOR SELECT
  TO authenticated
  USING (group_id = public.get_my_group_id());

-- Only owner can upsert their summaries (usually done by trigger/function)
CREATE POLICY "daily_summaries_insert_own"
  ON public.daily_summaries FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND group_id = public.get_my_group_id()
  );

CREATE POLICY "daily_summaries_update_own"
  ON public.daily_summaries FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================
-- ThreeFold - Atomic Database Functions / RPCs
-- ============================================================

-- ============================================================
-- CREATE GROUP WITH OWNER MEMBERSHIP (atomic)
-- ============================================================
CREATE OR REPLACE FUNCTION public.create_group_with_member(
  p_name TEXT,
  p_invite_code TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_group_id UUID;
  v_existing_group UUID;
  v_existing_role TEXT;
  v_next_owner UUID;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  -- Check if user is currently in a group
  SELECT group_id, role INTO v_existing_group, v_existing_role
  FROM public.group_members
  WHERE user_id = v_user_id
  LIMIT 1;

  -- If user is already in a circle, safely leave it before creating the new one
  IF v_existing_group IS NOT NULL THEN
    UPDATE public.study_sessions
    SET status = 'ended', ended_at = NOW()
    WHERE group_id = v_existing_group AND user_id = v_user_id AND status IN ('active', 'paused');

    IF v_existing_role = 'owner' THEN
      SELECT user_id INTO v_next_owner
      FROM public.group_members
      WHERE group_id = v_existing_group AND user_id != v_user_id
      ORDER BY joined_at ASC
      LIMIT 1;

      IF v_next_owner IS NOT NULL THEN
        UPDATE public.group_members
        SET role = 'owner'
        WHERE group_id = v_existing_group AND user_id = v_next_owner;

        UPDATE public.groups
        SET created_by = v_next_owner
        WHERE id = v_existing_group;
      END IF;
    END IF;

    DELETE FROM public.group_members
    WHERE group_id = v_existing_group AND user_id = v_user_id;

    INSERT INTO public.study_events (group_id, user_id, event_type, metadata)
    VALUES (v_existing_group, v_user_id, 'member_left', json_build_object('action', 'switched_circle')::jsonb);
  END IF;

  -- Create the group
  INSERT INTO public.groups (name, invite_code, created_by, max_members)
  VALUES (p_name, p_invite_code, v_user_id, 100)
  RETURNING id INTO v_group_id;

  -- Add creator as owner
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (v_group_id, v_user_id, 'owner');

  -- Create join event
  INSERT INTO public.study_events (group_id, user_id, event_type, metadata)
  VALUES (v_group_id, v_user_id, 'member_joined', json_build_object('action', 'created_group')::jsonb);

  RETURN json_build_object(
    'success', true,
    'group_id', v_group_id,
    'invite_code', p_invite_code
  );
END;
$$;

-- ============================================================
-- JOIN GROUP WITH INVITE CODE (atomic, auto-switches circle)
-- ============================================================
CREATE OR REPLACE FUNCTION public.join_group_with_code(
  p_invite_code TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_group_id UUID;
  v_max_members INTEGER;
  v_current_count INTEGER;
  v_existing_group UUID;
  v_existing_role TEXT;
  v_next_owner UUID;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  -- Find the group by invite code (lock the row)
  SELECT id, max_members INTO v_group_id, v_max_members
  FROM public.groups
  WHERE invite_code = p_invite_code
  FOR UPDATE;

  IF v_group_id IS NULL THEN
    RETURN json_build_object('error', 'Invalid invitation code');
  END IF;

  -- Check user current group
  SELECT group_id, role INTO v_existing_group, v_existing_role
  FROM public.group_members
  WHERE user_id = v_user_id
  LIMIT 1;

  IF v_existing_group = v_group_id THEN
    RETURN json_build_object('error', 'You are already a member of this study circle!');
  END IF;

  -- Count current members
  SELECT COUNT(*) INTO v_current_count
  FROM public.group_members
  WHERE group_id = v_group_id;

  IF v_current_count >= v_max_members THEN
    RETURN json_build_object('error', 'Group is already full');
  END IF;

  -- If user is already in another group, safely leave it
  IF v_existing_group IS NOT NULL THEN
    UPDATE public.study_sessions
    SET status = 'ended', ended_at = NOW()
    WHERE group_id = v_existing_group AND user_id = v_user_id AND status IN ('active', 'paused');

    IF v_existing_role = 'owner' THEN
      SELECT user_id INTO v_next_owner
      FROM public.group_members
      WHERE group_id = v_existing_group AND user_id != v_user_id
      ORDER BY joined_at ASC
      LIMIT 1;

      IF v_next_owner IS NOT NULL THEN
        UPDATE public.group_members
        SET role = 'owner'
        WHERE group_id = v_existing_group AND user_id = v_next_owner;

        UPDATE public.groups
        SET created_by = v_next_owner
        WHERE id = v_existing_group;
      END IF;
    END IF;

    DELETE FROM public.group_members
    WHERE group_id = v_existing_group AND user_id = v_user_id;

    INSERT INTO public.study_events (group_id, user_id, event_type, metadata)
    VALUES (v_existing_group, v_user_id, 'member_left', json_build_object('action', 'switched_circle')::jsonb);
  END IF;

  -- Add the new member
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (v_group_id, v_user_id, 'member')
  ON CONFLICT (group_id, user_id) DO UPDATE SET role = 'member';

  -- Create join event
  INSERT INTO public.study_events (group_id, user_id, event_type, metadata)
  VALUES (v_group_id, v_user_id, 'member_joined', json_build_object('action', 'joined_group')::jsonb);

  RETURN json_build_object(
    'success', true,
    'group_id', v_group_id
  );
END;
$$;

-- ============================================================
-- START STUDY SESSION (atomic, prevents duplicate active sessions)
-- ============================================================
CREATE OR REPLACE FUNCTION public.start_study_session()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_group_id UUID;
  v_session_id UUID;
  v_existing_session UUID;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  -- Get user's group
  SELECT group_id INTO v_group_id
  FROM public.group_members
  WHERE user_id = v_user_id;

  IF v_group_id IS NULL THEN
    RETURN json_build_object('error', 'Not a member of any group');
  END IF;

  -- Check for existing active session
  SELECT id INTO v_existing_session
  FROM public.study_sessions
  WHERE user_id = v_user_id AND status = 'active'
  FOR UPDATE;

  IF v_existing_session IS NOT NULL THEN
    RETURN json_build_object(
      'error', 'You already have an active study session',
      'session_id', v_existing_session
    );
  END IF;

  -- Create new session
  INSERT INTO public.study_sessions (group_id, user_id, started_at, status)
  VALUES (v_group_id, v_user_id, NOW(), 'active')
  RETURNING id INTO v_session_id;

  -- Log event
  INSERT INTO public.study_events (group_id, user_id, session_id, event_type)
  VALUES (v_group_id, v_user_id, v_session_id, 'study_started');

  RETURN json_build_object(
    'success', true,
    'session_id', v_session_id,
    'started_at', NOW()
  );
END;
$$;

-- ============================================================
-- PAUSE STUDY SESSION (atomic)
-- ============================================================
CREATE OR REPLACE FUNCTION public.pause_study_session()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_group_id UUID;
  v_session_id UUID;
  v_started_at TIMESTAMPTZ;
  v_duration INTEGER;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  SELECT group_id INTO v_group_id
  FROM public.group_members WHERE user_id = v_user_id;

  -- Get and lock the active session
  SELECT id, started_at INTO v_session_id, v_started_at
  FROM public.study_sessions
  WHERE user_id = v_user_id AND status = 'active'
  FOR UPDATE;

  IF v_session_id IS NULL THEN
    RETURN json_build_object('error', 'No active study session found');
  END IF;

  v_duration := EXTRACT(EPOCH FROM (NOW() - v_started_at))::INTEGER;

  -- Update session to paused
  UPDATE public.study_sessions
  SET status = 'paused',
      ended_at = NOW(),
      duration_seconds = v_duration
  WHERE id = v_session_id;

  -- Log event
  INSERT INTO public.study_events (group_id, user_id, session_id, event_type, metadata)
  VALUES (
    v_group_id, v_user_id, v_session_id, 'study_paused',
    json_build_object('duration_seconds', v_duration)::jsonb
  );

  -- Update daily summary
  PERFORM public.update_daily_summary(v_user_id, v_group_id, NOW()::DATE);

  RETURN json_build_object(
    'success', true,
    'session_id', v_session_id,
    'duration_seconds', v_duration
  );
END;
$$;

-- ============================================================
-- RESUME STUDY SESSION (creates a new segment)
-- ============================================================
CREATE OR REPLACE FUNCTION public.resume_study_session()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_group_id UUID;
  v_session_id UUID;
  v_existing_active UUID;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  SELECT group_id INTO v_group_id
  FROM public.group_members WHERE user_id = v_user_id;

  -- Check no active session already
  SELECT id INTO v_existing_active
  FROM public.study_sessions
  WHERE user_id = v_user_id AND status = 'active';

  IF v_existing_active IS NOT NULL THEN
    RETURN json_build_object('error', 'Already have an active session');
  END IF;

  -- Create new session segment
  INSERT INTO public.study_sessions (group_id, user_id, started_at, status)
  VALUES (v_group_id, v_user_id, NOW(), 'active')
  RETURNING id INTO v_session_id;

  -- Log event
  INSERT INTO public.study_events (group_id, user_id, session_id, event_type)
  VALUES (v_group_id, v_user_id, v_session_id, 'study_resumed');

  RETURN json_build_object(
    'success', true,
    'session_id', v_session_id,
    'started_at', NOW()
  );
END;
$$;

-- ============================================================
-- END STUDY SESSION (atomic)
-- ============================================================
CREATE OR REPLACE FUNCTION public.end_study_session()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_group_id UUID;
  v_session_id UUID;
  v_started_at TIMESTAMPTZ;
  v_duration INTEGER;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  SELECT group_id INTO v_group_id
  FROM public.group_members WHERE user_id = v_user_id;

  -- Get and lock the active session
  SELECT id, started_at INTO v_session_id, v_started_at
  FROM public.study_sessions
  WHERE user_id = v_user_id AND status = 'active'
  FOR UPDATE;

  IF v_session_id IS NULL THEN
    RETURN json_build_object('error', 'No active session to end');
  END IF;

  v_duration := EXTRACT(EPOCH FROM (NOW() - v_started_at))::INTEGER;

  UPDATE public.study_sessions
  SET status = 'ended',
      ended_at = NOW(),
      duration_seconds = v_duration
  WHERE id = v_session_id;

  -- Log event
  INSERT INTO public.study_events (group_id, user_id, session_id, event_type, metadata)
  VALUES (
    v_group_id, v_user_id, v_session_id, 'study_ended',
    json_build_object('duration_seconds', v_duration)::jsonb
  );

  -- Update daily summary
  PERFORM public.update_daily_summary(v_user_id, v_group_id, NOW()::DATE);

  RETURN json_build_object(
    'success', true,
    'session_id', v_session_id,
    'duration_seconds', v_duration
  );
END;
$$;

-- ============================================================
-- GET DAILY STUDY DURATION (sum of all sessions for a user/date)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_daily_study_seconds(
  p_user_id UUID,
  p_date DATE
)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total INTEGER;
  v_caller_group UUID;
  v_target_group UUID;
BEGIN
  -- Verify caller is in same group as target user
  SELECT group_id INTO v_caller_group FROM public.group_members WHERE user_id = auth.uid();
  SELECT group_id INTO v_target_group FROM public.group_members WHERE user_id = p_user_id;

  IF v_caller_group IS NULL OR v_caller_group != v_target_group THEN
    RETURN 0;
  END IF;

  SELECT COALESCE(
    SUM(
      CASE
        WHEN status = 'active' THEN
          EXTRACT(EPOCH FROM (NOW() - started_at))::INTEGER
        ELSE
          COALESCE(duration_seconds, 0)
      END
    ), 0
  )
  INTO v_total
  FROM public.study_sessions
  WHERE user_id = p_user_id
    AND started_at::DATE = p_date;

  RETURN v_total;
END;
$$;

-- ============================================================
-- UPDATE DAILY SUMMARY (upsert cache)
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_daily_summary(
  p_user_id UUID,
  p_group_id UUID,
  p_date DATE
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_seconds INTEGER;
  v_completed INTEGER;
  v_total INTEGER;
BEGIN
  -- Calculate total study seconds
  SELECT COALESCE(SUM(COALESCE(duration_seconds, 0)), 0)
  INTO v_total_seconds
  FROM public.study_sessions
  WHERE user_id = p_user_id
    AND group_id = p_group_id
    AND started_at::DATE = p_date
    AND status IN ('paused', 'ended');

  -- Count tasks
  SELECT
    COUNT(*) FILTER (WHERE is_completed),
    COUNT(*)
  INTO v_completed, v_total
  FROM public.tasks
  WHERE user_id = p_user_id
    AND group_id = p_group_id
    AND COALESCE(target_date, created_at::DATE) = p_date;

  -- Upsert summary
  INSERT INTO public.daily_summaries (group_id, user_id, summary_date, total_study_seconds, completed_tasks, total_tasks)
  VALUES (p_group_id, p_user_id, p_date, v_total_seconds, v_completed, v_total)
  ON CONFLICT (group_id, user_id, summary_date)
  DO UPDATE SET
    total_study_seconds = EXCLUDED.total_study_seconds,
    completed_tasks = EXCLUDED.completed_tasks,
    total_tasks = EXCLUDED.total_tasks,
    updated_at = NOW();
END;
$$;

-- ============================================================
-- TOGGLE TASK COMPLETION (atomic, with event logging)
-- ============================================================
CREATE OR REPLACE FUNCTION public.toggle_task_completion(
  p_task_id UUID,
  p_is_completed BOOLEAN
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_task_user_id UUID;
  v_group_id UUID;
  v_task_title TEXT;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  -- Get task details and verify ownership
  SELECT user_id, group_id, title INTO v_task_user_id, v_group_id, v_task_title
  FROM public.tasks
  WHERE id = p_task_id;

  IF v_task_user_id IS NULL THEN
    RETURN json_build_object('error', 'Task not found');
  END IF;

  IF v_task_user_id != v_user_id THEN
    RETURN json_build_object('error', 'Not authorized to modify this task');
  END IF;

  -- Update task
  UPDATE public.tasks
  SET
    is_completed = p_is_completed,
    completed_at = CASE WHEN p_is_completed THEN NOW() ELSE NULL END,
    updated_at = NOW()
  WHERE id = p_task_id;

  -- Log event
  IF p_is_completed THEN
    INSERT INTO public.study_events (group_id, user_id, event_type, metadata)
    VALUES (
      v_group_id, v_user_id, 'task_completed',
      json_build_object('task_id', p_task_id, 'task_title', v_task_title)::jsonb
    );
  END IF;

  -- Update daily summary
  PERFORM public.update_daily_summary(v_user_id, v_group_id, NOW()::DATE);

  RETURN json_build_object('success', true, 'is_completed', p_is_completed);
END;
$$;

-- ============================================================
-- UPDATE MEET URL (group members only)
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_meet_url(
  p_meet_url TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_group_id UUID;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  SELECT group_id INTO v_group_id
  FROM public.group_members WHERE user_id = v_user_id;

  IF v_group_id IS NULL THEN
    RETURN json_build_object('error', 'Not a member of any group');
  END IF;

  -- Validate URL format (must be Google Meet URL)
  IF p_meet_url IS NOT NULL AND p_meet_url != '' THEN
    IF p_meet_url !~ '^https://meet\.google\.com/[a-z]{3}-[a-z]{4}-[a-z]{3}$' THEN
      RETURN json_build_object('error', 'Invalid Google Meet URL format');
    END IF;
  END IF;

  UPDATE public.groups
  SET
    meet_url = NULLIF(p_meet_url, ''),
    meet_url_updated_by = v_user_id,
    meet_url_updated_at = NOW(),
    updated_at = NOW()
  WHERE id = v_group_id;

  -- Log event
  INSERT INTO public.study_events (group_id, user_id, event_type, metadata)
  VALUES (
    v_group_id, v_user_id, 'meet_updated',
    json_build_object('meet_url', p_meet_url)::jsonb
  );

  RETURN json_build_object('success', true);
END;
$$;

-- ============================================================
-- GET ANALYTICS DATA
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_group_analytics(
  p_days INTEGER DEFAULT 30
)
RETURNS JSON
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_group_id UUID;
  v_result JSON;
BEGIN
  v_user_id := auth.uid();
  SELECT group_id INTO v_group_id FROM public.group_members WHERE user_id = v_user_id;

  IF v_group_id IS NULL THEN
    RETURN json_build_object('error', 'Not in a group');
  END IF;

  SELECT json_build_object(
    'daily_study',
    (
      SELECT json_agg(row_to_json(d))
      FROM (
        SELECT
          started_at::DATE AS date,
          user_id,
          SUM(COALESCE(duration_seconds, 0)) AS total_seconds
        FROM public.study_sessions
        WHERE group_id = v_group_id
          AND started_at >= NOW() - (p_days || ' days')::INTERVAL
          AND status IN ('paused', 'ended')
        GROUP BY started_at::DATE, user_id
        ORDER BY date
      ) d
    ),
    'task_stats',
    (
      SELECT json_agg(row_to_json(t))
      FROM (
        SELECT
          user_id,
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE is_completed) AS completed
        FROM public.tasks
        WHERE group_id = v_group_id
          AND created_at >= NOW() - (p_days || ' days')::INTERVAL
        GROUP BY user_id
      ) t
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

-- ============================================================
-- ThreeFold - Supabase Realtime Configuration
-- ============================================================

-- Enable realtime for the tables that need live updates
-- Run this in Supabase SQL editor or add to supabase_realtime publication

DO $$
DECLARE
  t text;
  tables text[] := ARRAY['tasks', 'study_sessions', 'study_events', 'groups', 'profiles', 'daily_summaries'];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END LOOP;
END $$;

