-- ============================================================
-- Migration 006: Allow More Members & Admin Member Removal
-- ============================================================

-- 1. Remove strict 3-member constraint on groups table, allow up to 100 members
ALTER TABLE public.groups DROP CONSTRAINT IF EXISTS groups_max_members_check;
ALTER TABLE public.groups ADD CONSTRAINT groups_max_members_check CHECK (max_members > 0 AND max_members <= 100);
ALTER TABLE public.groups ALTER COLUMN max_members SET DEFAULT 100;
UPDATE public.groups SET max_members = 100;

-- 2. Update join_group_with_code function to support larger circle sizes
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
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  -- Check user is not already in a group
  SELECT group_id INTO v_existing_group
  FROM public.group_members
  WHERE user_id = v_user_id;

  IF v_existing_group IS NOT NULL THEN
    RETURN json_build_object('error', 'You are already in a circle. Leave your current circle to join another.');
  END IF;

  -- Find the group by invite code (lock the row)
  SELECT id, max_members INTO v_group_id, v_max_members
  FROM public.groups
  WHERE invite_code = p_invite_code
  FOR UPDATE;

  IF v_group_id IS NULL THEN
    RETURN json_build_object('error', 'Invalid invitation code');
  END IF;

  -- Count current members
  SELECT COUNT(*) INTO v_current_count
  FROM public.group_members
  WHERE group_id = v_group_id;

  IF v_current_count >= v_max_members THEN
    RETURN json_build_object('error', 'Circle is full (maximum capacity reached)');
  END IF;

  -- Add the new member
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (v_group_id, v_user_id, 'member')
  ON CONFLICT (group_id, user_id) DO NOTHING;

  -- Create join event
  INSERT INTO public.study_events (group_id, user_id, event_type, metadata)
  VALUES (v_group_id, v_user_id, 'member_joined', json_build_object('action', 'joined_group')::jsonb);

  RETURN json_build_object(
    'success', true,
    'group_id', v_group_id
  );
END;
$$;

-- 3. Create remove_group_member RPC (Only circle creator / owner can kick members)
CREATE OR REPLACE FUNCTION public.remove_group_member(
  p_target_user_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID;
  v_group_id UUID;
  v_caller_role TEXT;
  v_target_role TEXT;
  v_target_name TEXT;
BEGIN
  v_caller_id := auth.uid();

  IF v_caller_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  IF v_caller_id = p_target_user_id THEN
    RETURN json_build_object('error', 'You cannot remove yourself. Disband or leave circle instead.');
  END IF;

  -- Check caller is owner in their group
  SELECT group_id, role INTO v_group_id, v_caller_role
  FROM public.group_members
  WHERE user_id = v_caller_id;

  IF v_group_id IS NULL OR v_caller_role != 'owner' THEN
    RETURN json_build_object('error', 'Only the circle creator (admin) can remove members');
  END IF;

  -- Verify target is in the same group and is a member
  SELECT role INTO v_target_role
  FROM public.group_members
  WHERE group_id = v_group_id AND user_id = p_target_user_id;

  IF v_target_role IS NULL THEN
    RETURN json_build_object('error', 'User is not a member of this circle');
  END IF;

  IF v_target_role = 'owner' THEN
    RETURN json_build_object('error', 'Cannot remove circle creator');
  END IF;

  -- Get target profile name for event log
  SELECT full_name INTO v_target_name
  FROM public.profiles
  WHERE id = p_target_user_id;

  -- End active study sessions for removed member
  UPDATE public.study_sessions
  SET status = 'ended', ended_at = NOW()
  WHERE group_id = v_group_id AND user_id = p_target_user_id AND status IN ('active', 'paused');

  -- Delete from group_members
  DELETE FROM public.group_members
  WHERE group_id = v_group_id AND user_id = p_target_user_id;

  -- Log removal event
  INSERT INTO public.study_events (group_id, user_id, event_type, metadata)
  VALUES (
    v_group_id,
    v_caller_id,
    'member_left',
    json_build_object(
      'action', 'removed_by_admin',
      'removed_user_id', p_target_user_id,
      'removed_user_name', COALESCE(v_target_name, 'Member')
    )::jsonb
  );

  RETURN json_build_object(
    'success', true,
    'removed_user_id', p_target_user_id
  );
END;
$$;

-- 4. Add DELETE RLS policy for owners on group_members
DROP POLICY IF EXISTS "group_members_delete_owner" ON public.group_members;
CREATE POLICY "group_members_delete_owner"
  ON public.group_members FOR DELETE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR group_id IN (
      SELECT gm.group_id FROM public.group_members gm
      WHERE gm.user_id = auth.uid() AND gm.role = 'owner'
    )
  );

