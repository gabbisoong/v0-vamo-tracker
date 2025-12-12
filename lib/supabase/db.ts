import { supabase } from "./client";
import type {
  Evidence,
  InsertTables,
  Lead,
  PotentialCustomer,
  Profile,
  UpdateTables,
  UserStats,
  Workspace,
  WorkspaceInvitation,
  WorkspaceMember,
  WorkspaceMemberWithProfile,
  WorkspaceRole,
} from "./types";

// =============================================================================
// PROFILES
// =============================================================================

export async function ensureProfile(userId: string, name?: string): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .upsert(
      { user_id: userId, name: name ?? "" },
      { onConflict: "user_id", ignoreDuplicates: true }
    );

  if (error) {
    throw new Error(`Failed to ensure profile: ${error.message}`);
  }
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch profile: ${error.message}`);
  }

  return data;
}

export interface ProfileUpdates {
  name?: string;
  avatar?: string;
  phone?: string;
  linkedin_url?: string;
  github_url?: string;
  twitter_url?: string;
  timezone?: string;
  role?: string;
  location?: string;
}

export async function updateProfile(
  userId: string,
  updates: ProfileUpdates
): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update profile: ${error.message}`);
  }

  return data;
}

/**
 * Get all profiles for team page display
 * Only returns profiles with names set (to filter out incomplete profiles)
 */
export async function getAllProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .neq("name", "")
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch profiles: ${error.message}`);
  }

  return data ?? [];
}

// =============================================================================
// USER STATS
// =============================================================================

export async function getUserStats(userId: string): Promise<UserStats | null> {
  const { data, error } = await supabase
    .from("user_stats")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (error) {
    // PGRST116 = no rows returned, which is fine for new users
    if (error.code === "PGRST116") return null;
    throw new Error(`Failed to fetch user stats: ${error.message}`);
  }

  return data;
}

export async function updateUserStats(
  userId: string,
  updates: Partial<Omit<UpdateTables<"user_stats">, "id" | "user_id">>
): Promise<UserStats> {
  // Use upsert to handle case where row doesn't exist yet
  // (e.g., user created before migration was applied)
  const { data, error } = await supabase
    .from("user_stats")
    .upsert(
      { user_id: userId, ...updates },
      { onConflict: "user_id" }
    )
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update user stats: ${error.message}`);
  }

  return data;
}

// =============================================================================
// EVIDENCE
// =============================================================================

export async function getEvidence(userId: string): Promise<Evidence[]> {
  const { data, error } = await supabase
    .from("evidence")
    .select("*")
    .eq("user_id", userId)
    .order("timestamp", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch evidence: ${error.message}`);
  }

  return (data ?? []) as Evidence[];
}

export async function addEvidence(
  userId: string,
  evidence: Omit<InsertTables<"evidence">, "user_id" | "id">,
  workspaceId?: string | null
): Promise<Evidence> {
  const { data, error } = await supabase
    .from("evidence")
    .insert({ ...evidence, user_id: userId, workspace_id: workspaceId ?? null })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to add evidence: ${error.message}`);
  }

  return data as Evidence;
}

export async function deleteEvidence(evidenceId: string): Promise<void> {
  const { error } = await supabase
    .from("evidence")
    .delete()
    .eq("id", evidenceId);

  if (error) {
    throw new Error(`Failed to delete evidence: ${error.message}`);
  }
}

// =============================================================================
// LEADS
// =============================================================================

export async function getLeads(userId: string): Promise<Lead[]> {
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch leads: ${error.message}`);
  }

  return (data ?? []) as Lead[];
}

export async function addLead(
  userId: string,
  lead: Omit<InsertTables<"leads">, "user_id" | "id">,
  workspaceId?: string | null
): Promise<Lead> {
  const { data, error } = await supabase
    .from("leads")
    .insert({ ...lead, user_id: userId, workspace_id: workspaceId ?? null })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to add lead: ${error.message}`);
  }

  return data as Lead;
}

export async function updateLead(
  leadId: string,
  updates: Partial<Omit<UpdateTables<"leads">, "id" | "user_id">>
): Promise<Lead> {
  const { data, error } = await supabase
    .from("leads")
    .update(updates)
    .eq("id", leadId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update lead: ${error.message}`);
  }

  return data as Lead;
}

export async function deleteLead(leadId: string): Promise<void> {
  const { error } = await supabase
    .from("leads")
    .delete()
    .eq("id", leadId);

  if (error) {
    throw new Error(`Failed to delete lead: ${error.message}`);
  }
}

// =============================================================================
// POTENTIAL CUSTOMERS & REVEALS
// =============================================================================

export async function getPotentialCustomers(): Promise<PotentialCustomer[]> {
  const { data, error } = await supabase
    .from("potential_customers")
    .select("*")
    .eq("is_template", false)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch potential customers: ${error.message}`);
  }

  return data ?? [];
}

export async function getUserReveals(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("user_reveals")
    .select("customer_id")
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to fetch user reveals: ${error.message}`);
  }

  return data?.map((r) => r.customer_id) ?? [];
}

/**
 * Add a reveal for a customer.
 * @returns true if the reveal was newly inserted, false if already revealed (duplicate)
 */
export async function addReveal(
  userId: string,
  customerId: string
): Promise<boolean> {
  const { error } = await supabase
    .from("user_reveals")
    .insert({ user_id: userId, customer_id: customerId });

  if (error) {
    // Duplicate key error = user already revealed this customer
    if (error.code === "23505") return false;
    throw new Error(`Failed to add reveal: ${error.message}`);
  }

  return true;
}

// =============================================================================
// ADMIN: POTENTIAL CUSTOMERS CRUD
// =============================================================================

export async function getAllPotentialCustomers(): Promise<PotentialCustomer[]> {
  const { data, error } = await supabase
    .from("potential_customers")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch potential customers: ${error.message}`);
  }

  return data ?? [];
}

export async function addPotentialCustomer(
  customer: Omit<InsertTables<"potential_customers">, "id">
): Promise<PotentialCustomer> {
  const { data, error } = await supabase
    .from("potential_customers")
    .insert(customer)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to add potential customer: ${error.message}`);
  }

  return data;
}

export async function updatePotentialCustomer(
  customerId: string,
  updates: Partial<Omit<UpdateTables<"potential_customers">, "id">>
): Promise<PotentialCustomer> {
  const { data, error } = await supabase
    .from("potential_customers")
    .update(updates)
    .eq("id", customerId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update potential customer: ${error.message}`);
  }

  return data;
}

export async function deletePotentialCustomer(customerId: string): Promise<void> {
  const { error } = await supabase
    .from("potential_customers")
    .delete()
    .eq("id", customerId);

  if (error) {
    throw new Error(`Failed to delete potential customer: ${error.message}`);
  }
}

// =============================================================================
// COMBINED DATA FETCH (for store initialization)
// =============================================================================

export interface UserData {
  stats: UserStats | null;
  evidence: Evidence[];
  leads: Lead[];
  potentialCustomers: PotentialCustomer[];
  revealedCustomerIds: string[];
}

export async function fetchAllUserData(userId: string): Promise<UserData> {
  await ensureProfile(userId);

  const [stats, evidence, leads, potentialCustomers, revealedCustomerIds] =
    await Promise.all([
      getUserStats(userId),
      getEvidence(userId),
      getLeads(userId),
      getPotentialCustomers(),
      getUserReveals(userId),
    ]);

  return {
    stats,
    evidence,
    leads,
    potentialCustomers,
    revealedCustomerIds,
  };
}

// =============================================================================
// WORKSPACES
// =============================================================================

/**
 * Get user's workspace and membership info
 */
export async function getUserWorkspace(userId: string): Promise<{
  workspace: Workspace;
  membership: WorkspaceMember;
} | null> {
  // First get the membership
  const { data: memberData, error: memberError } = await supabase
    .from("workspace_members")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (memberError) {
    throw new Error(`Failed to fetch user workspace membership: ${memberError.message}`);
  }

  if (!memberData) {
    return null;
  }

  // Then get the workspace
  const { data: workspaceData, error: workspaceError } = await supabase
    .from("workspaces")
    .select("*")
    .eq("id", memberData.workspace_id)
    .single();

  if (workspaceError) {
    throw new Error(`Failed to fetch workspace: ${workspaceError.message}`);
  }

  return {
    workspace: workspaceData,
    membership: memberData,
  };
}

/**
 * Get workspace by ID
 */
export async function getWorkspace(workspaceId: string): Promise<Workspace | null> {
  const { data, error } = await supabase
    .from("workspaces")
    .select("*")
    .eq("id", workspaceId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch workspace: ${error.message}`);
  }

  return data;
}

/**
 * Update workspace name
 */
export async function updateWorkspace(
  workspaceId: string,
  updates: { name: string }
): Promise<Workspace> {
  const { data, error } = await supabase
    .from("workspaces")
    .update({
      name: updates.name,
      updated_at: new Date().toISOString(),
    })
    .eq("id", workspaceId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update workspace: ${error.message}`);
  }

  return data;
}

/**
 * Get all members of a workspace with their profiles
 */
export async function getWorkspaceMembers(
  workspaceId: string
): Promise<WorkspaceMemberWithProfile[]> {
  // Get workspace members
  const { data: membersData, error: membersError } = await supabase
    .from("workspace_members")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("joined_at", { ascending: true });

  if (membersError) {
    throw new Error(`Failed to fetch workspace members: ${membersError.message}`);
  }

  if (!membersData || membersData.length === 0) {
    return [];
  }

  // Get profiles for all member user_ids
  // Note: profiles.user_id links to auth.users, not profiles.id
  const userIds = membersData.map((m) => m.user_id);
  const { data: profilesData, error: profilesError } = await supabase
    .from("profiles")
    .select("*")
    .in("user_id", userIds);

  if (profilesError) {
    throw new Error(`Failed to fetch member profiles: ${profilesError.message}`);
  }

  // Create a map of user_id to profile
  const profileMap = new Map<string, Profile>();
  for (const profile of profilesData ?? []) {
    profileMap.set(profile.user_id, profile);
  }

  return membersData.map((member) => ({
    id: member.id,
    workspace_id: member.workspace_id,
    user_id: member.user_id,
    role: member.role as WorkspaceRole,
    joined_at: member.joined_at,
    profiles: profileMap.get(member.user_id) ?? null,
  }));
}

/**
 * Get all profiles in a workspace for team page
 */
export async function getWorkspaceProfiles(workspaceId: string): Promise<Profile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("workspace_id", workspaceId)
    .neq("name", "")
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch workspace profiles: ${error.message}`);
  }

  return data ?? [];
}

/**
 * Lead with owner profile info (for team view)
 */
export type LeadWithOwner = Lead & {
  profiles: Pick<Profile, 'id' | 'name' | 'avatar'> | null;
};

/**
 * Get all leads in a workspace (for shared view)
 */
export async function getWorkspaceLeads(workspaceId: string): Promise<LeadWithOwner[]> {
  // Get all leads in workspace
  const { data: leadsData, error: leadsError } = await supabase
    .from("leads")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (leadsError) {
    throw new Error(`Failed to fetch workspace leads: ${leadsError.message}`);
  }

  if (!leadsData || leadsData.length === 0) {
    return [];
  }

  // Get unique user_ids from leads
  const userIds = [...new Set(leadsData.map((l) => l.user_id))];

  // Fetch profiles for those users
  // Note: profiles.user_id links to auth.users, not profiles.id
  const { data: profilesData, error: profilesError } = await supabase
    .from("profiles")
    .select("id, name, avatar, user_id")
    .in("user_id", userIds);

  if (profilesError) {
    throw new Error(`Failed to fetch profiles for leads: ${profilesError.message}`);
  }

  // Create a map of user_id to profile
  const profileMap = new Map<string, Pick<Profile, 'id' | 'name' | 'avatar'>>();
  for (const profile of profilesData ?? []) {
    profileMap.set(profile.user_id, { id: profile.id, name: profile.name, avatar: profile.avatar });
  }

  return leadsData.map((lead) => ({
    ...lead,
    profiles: profileMap.get(lead.user_id) ?? null,
  }));
}

/**
 * Get all evidence in a workspace (for shared view)
 */
export async function getWorkspaceEvidence(workspaceId: string): Promise<Evidence[]> {
  const { data, error } = await supabase
    .from("evidence")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("timestamp", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch workspace evidence: ${error.message}`);
  }

  return (data ?? []) as Evidence[];
}

/**
 * Remove a member from workspace (owner only, or self-remove)
 */
export async function removeMemberFromWorkspace(
  workspaceId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from("workspace_members")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to remove member: ${error.message}`);
  }

  // Clear workspace_id from their profile
  await supabase
    .from("profiles")
    .update({ workspace_id: null })
    .eq("user_id", userId);
}

// =============================================================================
// WORKSPACE INVITATIONS
// =============================================================================

/**
 * Create a workspace invitation
 */
export async function createWorkspaceInvitation(
  workspaceId: string,
  email: string,
  invitedBy: string
): Promise<WorkspaceInvitation> {
  const { data, error } = await supabase
    .from("workspace_invitations")
    .insert({
      workspace_id: workspaceId,
      email: email.toLowerCase().trim(),
      invited_by: invitedBy,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create invitation: ${error.message}`);
  }

  return data;
}

/**
 * Get invitation by token (for accepting)
 */
export async function getInvitationByToken(
  token: string
): Promise<(WorkspaceInvitation & { workspaces: Workspace }) | null> {
  // Get invitation by token
  const { data: invitationData, error: invitationError } = await supabase
    .from("workspace_invitations")
    .select("*")
    .eq("token", token)
    .is("accepted_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (invitationError) {
    throw new Error(`Failed to fetch invitation: ${invitationError.message}`);
  }

  if (!invitationData) return null;

  // Get the workspace
  const { data: workspaceData, error: workspaceError } = await supabase
    .from("workspaces")
    .select("*")
    .eq("id", invitationData.workspace_id)
    .single();

  if (workspaceError) {
    throw new Error(`Failed to fetch workspace for invitation: ${workspaceError.message}`);
  }

  return {
    ...invitationData,
    workspaces: workspaceData,
  };
}

/**
 * Get pending invitations for a workspace (owner view)
 */
export async function getWorkspaceInvitations(
  workspaceId: string
): Promise<WorkspaceInvitation[]> {
  const { data, error } = await supabase
    .from("workspace_invitations")
    .select("*")
    .eq("workspace_id", workspaceId)
    .is("accepted_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch invitations: ${error.message}`);
  }

  return data ?? [];
}

/**
 * Accept a workspace invitation (existing user joining)
 */
export async function acceptWorkspaceInvitation(
  token: string,
  userId: string
): Promise<{ workspace: Workspace }> {
  // Get the invitation
  const invitation = await getInvitationByToken(token);
  if (!invitation) {
    throw new Error("Invalid or expired invitation");
  }

  // Check if user is already in a workspace
  const existingMembership = await getUserWorkspace(userId);
  if (existingMembership) {
    // Remove from old workspace first (single workspace model)
    await removeMemberFromWorkspace(
      existingMembership.workspace.id,
      userId
    );
  }

  // Add user to workspace
  const { error: memberError } = await supabase
    .from("workspace_members")
    .insert({
      workspace_id: invitation.workspace_id,
      user_id: userId,
      role: "member" as WorkspaceRole,
    });

  if (memberError) {
    throw new Error(`Failed to join workspace: ${memberError.message}`);
  }

  // Update user's data with workspace_id
  await Promise.all([
    supabase
      .from("profiles")
      .update({ workspace_id: invitation.workspace_id })
      .eq("user_id", userId),
    supabase
      .from("user_stats")
      .update({ workspace_id: invitation.workspace_id })
      .eq("user_id", userId),
  ]);

  // Mark invitation as accepted
  await supabase
    .from("workspace_invitations")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invitation.id);

  return { workspace: invitation.workspaces };
}

/**
 * Delete a workspace invitation
 */
export async function deleteWorkspaceInvitation(
  invitationId: string
): Promise<void> {
  const { error } = await supabase
    .from("workspace_invitations")
    .delete()
    .eq("id", invitationId);

  if (error) {
    throw new Error(`Failed to delete invitation: ${error.message}`);
  }
}
