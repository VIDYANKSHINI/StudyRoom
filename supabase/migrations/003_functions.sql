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
    RETURN json_build_object('error', 'You are already in a group');
  END IF;

  -- Create the group
  INSERT INTO public.groups (name, invite_code, created_by)
  VALUES (p_name, p_invite_code, v_user_id)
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
-- JOIN GROUP WITH INVITE CODE (atomic, enforces 3-member limit)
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
    RETURN json_build_object('error', 'You are already in a group');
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
    RETURN json_build_object('error', 'Group is already full (maximum 3 members)');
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

