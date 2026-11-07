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
CREATE POLICY "groups_select_members"
  ON public.groups FOR SELECT
  TO authenticated
  USING (public.is_group_member(id));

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

