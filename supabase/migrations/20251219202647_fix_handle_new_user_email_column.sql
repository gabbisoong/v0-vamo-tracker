-- ============================================================================
-- FIX: handle_new_user function has incorrect column references
--
-- Bug 1: profiles table uses user_id (not id) to reference auth.users,
--        and has no email column (email is in auth.users)
-- Bug 2: user_stats table has no start_date column
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_workspace_id UUID;
  pending_invitation RECORD;
BEGIN
  -- Check for pending invitation by email
  SELECT * INTO pending_invitation
  FROM workspace_invitations
  WHERE LOWER(email) = LOWER(NEW.email)
    AND accepted_at IS NULL
    AND expires_at > NOW()
  ORDER BY created_at DESC
  LIMIT 1;

  IF pending_invitation IS NOT NULL THEN
    -- User was invited - join existing workspace as member
    new_workspace_id := pending_invitation.workspace_id;

    -- Add as member (not owner)
    INSERT INTO workspace_members (workspace_id, user_id, role)
    VALUES (new_workspace_id, NEW.id, 'member')
    ON CONFLICT (workspace_id, user_id) DO NOTHING;

    -- Mark invitation as accepted
    UPDATE workspace_invitations
    SET accepted_at = NOW()
    WHERE id = pending_invitation.id;
  ELSE
    -- New user without invitation - create their own workspace
    INSERT INTO workspaces (name, owner_id)
    VALUES ('My Workspace', NEW.id)
    RETURNING id INTO new_workspace_id;

    -- Add as owner
    INSERT INTO workspace_members (workspace_id, user_id, role)
    VALUES (new_workspace_id, NEW.id, 'owner');
  END IF;

  -- Create profile with workspace
  -- FIX: use user_id (not id), remove email (column doesn't exist)
  INSERT INTO profiles (user_id, workspace_id)
  VALUES (NEW.id, new_workspace_id)
  ON CONFLICT (user_id) DO UPDATE SET workspace_id = new_workspace_id;

  -- Create user_stats with workspace
  -- FIX: remove start_date (column doesn't exist)
  INSERT INTO user_stats (user_id, workspace_id)
  VALUES (NEW.id, new_workspace_id)
  ON CONFLICT (user_id) DO UPDATE SET workspace_id = new_workspace_id;

  RETURN NEW;
END;
$$;
