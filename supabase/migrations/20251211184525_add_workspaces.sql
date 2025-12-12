-- ============================================================================
-- WORKSPACES FEATURE
-- Adds multi-tenant workspace support with team collaboration
-- ============================================================================

-- ============================================================================
-- NEW TABLES
-- ============================================================================

-- Workspaces: represents a team/organization
CREATE TABLE public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_workspaces_owner_id ON public.workspaces(owner_id);

-- Workspace Members: tracks which users belong to which workspace
CREATE TABLE public.workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'member')) DEFAULT 'member',
  joined_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(workspace_id, user_id)
);

CREATE INDEX idx_workspace_members_workspace_id ON public.workspace_members(workspace_id);
CREATE INDEX idx_workspace_members_user_id ON public.workspace_members(user_id);

-- Workspace Invitations: email invitations to join workspaces
CREATE TABLE public.workspace_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  email TEXT NOT NULL,
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  token UUID DEFAULT gen_random_uuid() NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days') NOT NULL,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_workspace_invitations_token ON public.workspace_invitations(token);
CREATE INDEX idx_workspace_invitations_email ON public.workspace_invitations(email);
CREATE INDEX idx_workspace_invitations_workspace_id ON public.workspace_invitations(workspace_id);

-- ============================================================================
-- MODIFY EXISTING TABLES - Add workspace_id
-- ============================================================================

-- Add workspace_id to profiles
ALTER TABLE public.profiles
ADD COLUMN workspace_id UUID REFERENCES public.workspaces(id) ON DELETE SET NULL;

CREATE INDEX idx_profiles_workspace_id ON public.profiles(workspace_id);

-- Add workspace_id to evidence
ALTER TABLE public.evidence
ADD COLUMN workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE;

CREATE INDEX idx_evidence_workspace_id ON public.evidence(workspace_id);

-- Add workspace_id to leads
ALTER TABLE public.leads
ADD COLUMN workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE;

CREATE INDEX idx_leads_workspace_id ON public.leads(workspace_id);

-- Add workspace_id to user_stats
ALTER TABLE public.user_stats
ADD COLUMN workspace_id UUID REFERENCES public.workspaces(id) ON DELETE SET NULL;

CREATE INDEX idx_user_stats_workspace_id ON public.user_stats(workspace_id);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger for workspaces updated_at
CREATE TRIGGER set_workspaces_updated_at
  BEFORE UPDATE ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Get user's workspace ID
CREATE OR REPLACE FUNCTION public.get_user_workspace_id()
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() LIMIT 1;
$$;

-- Check if user is workspace owner
CREATE OR REPLACE FUNCTION public.is_workspace_owner(ws_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = ws_id
    AND user_id = auth.uid()
    AND role = 'owner'
  );
$$;

-- Check if user is workspace member (owner or member)
CREATE OR REPLACE FUNCTION public.is_workspace_member(ws_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = ws_id
    AND user_id = auth.uid()
  );
$$;

-- ============================================================================
-- RLS - NEW TABLES
-- ============================================================================

-- Enable RLS
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_invitations ENABLE ROW LEVEL SECURITY;

-- Workspaces policies
CREATE POLICY "Members can view their workspace" ON public.workspaces
  FOR SELECT USING (public.is_workspace_member(id));

CREATE POLICY "Owners can update their workspace" ON public.workspaces
  FOR UPDATE USING (public.is_workspace_owner(id));

CREATE POLICY "Authenticated users can create workspaces" ON public.workspaces
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);

-- Workspace members policies
CREATE POLICY "Members can view workspace members" ON public.workspace_members
  FOR SELECT USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Owners can add members" ON public.workspace_members
  FOR INSERT WITH CHECK (
    public.is_workspace_owner(workspace_id) OR
    (user_id = auth.uid() AND role = 'owner')
  );

CREATE POLICY "Owners can remove members or self-remove" ON public.workspace_members
  FOR DELETE USING (public.is_workspace_owner(workspace_id) OR user_id = auth.uid());

-- Workspace invitations policies
CREATE POLICY "Owners can view invitations" ON public.workspace_invitations
  FOR SELECT USING (public.is_workspace_owner(workspace_id));

CREATE POLICY "Anyone can view invitation by token for accepting" ON public.workspace_invitations
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Owners can create invitations" ON public.workspace_invitations
  FOR INSERT WITH CHECK (public.is_workspace_owner(workspace_id));

CREATE POLICY "Owners can delete invitations" ON public.workspace_invitations
  FOR DELETE USING (public.is_workspace_owner(workspace_id));

CREATE POLICY "Authenticated users can update invitations" ON public.workspace_invitations
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- ============================================================================
-- RLS - UPDATE EXISTING TABLES FOR WORKSPACE SHARING
-- ============================================================================

-- Profiles: workspace members can view workspace profiles
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON public.profiles;

CREATE POLICY "Users can view workspace profiles" ON public.profiles
  FOR SELECT USING (
    auth.uid() = id OR
    auth.uid() = user_id OR
    (workspace_id IS NOT NULL AND public.is_workspace_member(workspace_id))
  );

-- Evidence: workspace members can view all workspace evidence
DROP POLICY IF EXISTS "Users can view own evidence" ON public.evidence;

CREATE POLICY "Users can view workspace evidence" ON public.evidence
  FOR SELECT USING (
    auth.uid() = user_id OR
    (workspace_id IS NOT NULL AND public.is_workspace_member(workspace_id))
  );

-- Leads: workspace members can view all workspace leads
DROP POLICY IF EXISTS "Users can view own leads" ON public.leads;

CREATE POLICY "Users can view workspace leads" ON public.leads
  FOR SELECT USING (
    auth.uid() = user_id OR
    (workspace_id IS NOT NULL AND public.is_workspace_member(workspace_id))
  );

-- User stats: workspace members can view all workspace stats
DROP POLICY IF EXISTS "Users can view own stats" ON public.user_stats;

CREATE POLICY "Users can view workspace stats" ON public.user_stats
  FOR SELECT USING (
    auth.uid() = user_id OR
    (workspace_id IS NOT NULL AND public.is_workspace_member(workspace_id))
  );

-- ============================================================================
-- UPDATE handle_new_user TRIGGER
-- Creates workspace for new users or joins existing if invited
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
  INSERT INTO profiles (id, email, workspace_id)
  VALUES (NEW.id, NEW.email, new_workspace_id)
  ON CONFLICT (id) DO UPDATE SET workspace_id = new_workspace_id;

  -- Create user_stats with workspace
  INSERT INTO user_stats (user_id, start_date, workspace_id)
  VALUES (NEW.id, NOW(), new_workspace_id)
  ON CONFLICT (user_id) DO UPDATE SET workspace_id = new_workspace_id;

  RETURN NEW;
END;
$$;

-- ============================================================================
-- DATA MIGRATION - Existing Users
-- Each existing user gets their own workspace
-- ============================================================================

DO $$
DECLARE
  user_record RECORD;
  new_workspace_id UUID;
BEGIN
  -- For each existing user without a workspace membership
  FOR user_record IN
    SELECT DISTINCT u.id AS user_id, p.name, u.email
    FROM auth.users u
    LEFT JOIN profiles p ON p.user_id = u.id OR p.id = u.id
    WHERE NOT EXISTS (
      SELECT 1 FROM workspace_members wm WHERE wm.user_id = u.id
    )
  LOOP
    -- Create a workspace for this user
    INSERT INTO workspaces (name, owner_id)
    VALUES (
      COALESCE(NULLIF(user_record.name, ''), 'My') || '''s Workspace',
      user_record.user_id
    )
    RETURNING id INTO new_workspace_id;

    -- Add user as owner
    INSERT INTO workspace_members (workspace_id, user_id, role)
    VALUES (new_workspace_id, user_record.user_id, 'owner');

    -- Update user's profile with workspace_id
    UPDATE profiles
    SET workspace_id = new_workspace_id
    WHERE user_id = user_record.user_id OR id = user_record.user_id;

    -- Update user's stats with workspace_id
    UPDATE user_stats
    SET workspace_id = new_workspace_id
    WHERE user_id = user_record.user_id;

    -- Update user's evidence with workspace_id
    UPDATE evidence
    SET workspace_id = new_workspace_id
    WHERE user_id = user_record.user_id;

    -- Update user's leads with workspace_id
    UPDATE leads
    SET workspace_id = new_workspace_id
    WHERE user_id = user_record.user_id;
  END LOOP;
END $$;
