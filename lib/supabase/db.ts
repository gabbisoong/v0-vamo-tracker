import { supabase } from "./client";
import type {
  Evidence,
  InsertTables,
  Lead,
  PotentialCustomer,
  Profile,
  UpdateTables,
  UserStats,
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
  evidence: Omit<InsertTables<"evidence">, "user_id" | "id">
): Promise<Evidence> {
  const { data, error } = await supabase
    .from("evidence")
    .insert({ ...evidence, user_id: userId })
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
  lead: Omit<InsertTables<"leads">, "user_id" | "id">
): Promise<Lead> {
  const { data, error } = await supabase
    .from("leads")
    .insert({ ...lead, user_id: userId })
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
