-- ============================================================
-- Migration 007: Allow Circle Switching & Joining Another Circle
-- ============================================================

-- 1. Update create_group_with_member to automatically switch circles if user is already in one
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
    -- End active study sessions in old group
    UPDATE public.study_sessions
    SET status = 'ended', ended_at = NOW()
    WHERE group_id = v_existing_group AND user_id = v_user_id AND status IN ('active', 'paused');

    -- If user was owner of old group, transfer ownership to oldest remaining member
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

    -- Delete user from old circle
    DELETE FROM public.group_members
    WHERE group_id = v_existing_group AND user_id = v_user_id;

    -- Log departure event
    INSERT INTO public.study_events (group_id, user_id, event_type, metadata)
    VALUES (v_existing_group, v_user_id, 'member_left', json_build_object('action', 'switched_circle')::jsonb);
  END IF;

  -- Create the new group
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

-- 2. Update join_group_with_code to automatically switch circles if user is already in one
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

  -- Find the target group by invite code (lock row)
  SELECT id, max_members INTO v_group_id, v_max_members
  FROM public.groups
  WHERE invite_code = p_invite_code
  FOR UPDATE;

  IF v_group_id IS NULL THEN
    RETURN json_build_object('error', 'Invalid invitation code');
  END IF;

  -- Check if user is currently in a group
  SELECT group_id, role INTO v_existing_group, v_existing_role
  FROM public.group_members
  WHERE user_id = v_user_id
  LIMIT 1;

  -- If user is already in THIS exact group
  IF v_existing_group = v_group_id THEN
    RETURN json_build_object('error', 'You are already a member of this study circle!');
  END IF;

  -- Count current members of target circle
  SELECT COUNT(*) INTO v_current_count
  FROM public.group_members
  WHERE group_id = v_group_id;

  IF v_current_count >= v_max_members THEN
    RETURN json_build_object('error', 'Circle is full (maximum capacity reached)');
  END IF;

  -- If user is currently in another group, safely leave it
  IF v_existing_group IS NOT NULL THEN
    -- End active study sessions in old group
    UPDATE public.study_sessions
    SET status = 'ended', ended_at = NOW()
    WHERE group_id = v_existing_group AND user_id = v_user_id AND status IN ('active', 'paused');

    -- If user was owner of old group, transfer ownership to oldest remaining member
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

    -- Delete user from old circle
    DELETE FROM public.group_members
    WHERE group_id = v_existing_group AND user_id = v_user_id;

    -- Log departure event
    INSERT INTO public.study_events (group_id, user_id, event_type, metadata)
    VALUES (v_existing_group, v_user_id, 'member_left', json_build_object('action', 'switched_circle')::jsonb);
  END IF;

  -- Add user as member to new circle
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

-- 3. Fix RLS policy on public.groups to allow authenticated users to read groups
-- (Prevents 'new row violates row-level security policy for table "groups"' on INSERT and allows invite code lookups)
DROP POLICY IF EXISTS "groups_select_members" ON public.groups;
DROP POLICY IF EXISTS "groups_select_authenticated" ON public.groups;
CREATE POLICY "groups_select_authenticated"
  ON public.groups FOR SELECT
  TO authenticated
  USING (true);


