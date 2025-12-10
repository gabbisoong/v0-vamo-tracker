import { supabase } from "./client";
import type { Database } from "./types";

type UsersOverviewRow = Database["public"]["Views"]["users_overview"]["Row"];

export interface AdminStats {
  totalUsers: number;
  activeToday: number;
  totalEvidence: number;
  securedLeads: number;
}

export interface UserRow {
  userId: string;
  email: string;
  streak: number;
  pineapples: number;
  lastCommitDate: string | null;
  createdAt: string;
}

export interface AdminProfile {
  id: string;
  userId: string;
  name?: string | null;
  avatar?: string | null;
}

export interface PipelineStats {
  stage: string;
  count: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  const today = new Date().toISOString().split("T")[0];

  const [usersResult, activeResult, evidenceResult, securedResult] =
    await Promise.all([
      supabase.from("user_stats").select("id", { count: "exact", head: true }),
      supabase
        .from("user_stats")
        .select("id", { count: "exact", head: true })
        .eq("last_commit_date", today),
      supabase.from("evidence").select("id", { count: "exact", head: true }),
      supabase
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("stage", "secured"),
    ]);

  return {
    totalUsers: usersResult.count ?? 0,
    activeToday: activeResult.count ?? 0,
    totalEvidence: evidenceResult.count ?? 0,
    securedLeads: securedResult.count ?? 0,
  };
}

export async function getUsers(): Promise<UserRow[]> {
  const { data, error } = await supabase
    .from("users_overview" as "user_stats")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<UsersOverviewRow[]>();

  if (error) throw new Error(error.message);

  return (data ?? []).map((s) => ({
    userId: s.user_id,
    email: s.email,
    streak: s.streak,
    pineapples: s.pineapples,
    lastCommitDate: s.last_commit_date,
    createdAt: s.created_at,
  }));
}

export async function getAdminProfile(userId: string): Promise<AdminProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, avatar")
    .eq("user_id", userId)
    .eq("is_hermes", true)
    .maybeSingle();

  if (error || !data) return null;

  const { id, name, avatar } = data;

  return {
    userId,
    id: String(id),
    name: name,
    avatar: avatar ?? ''
  };
}

export async function getPipelineStats(): Promise<PipelineStats[]> {
  const stages = [
    "setup-call",
    "discovery",
    "demo",
    "pricing",
    "secured",
    "did-not-close",
  ];

  const results = await Promise.all(
    stages.map(async (stage) => {
      const { count } = await supabase
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("stage", stage);
      return { stage, count: count ?? 0 };
    })
  );

  return results;
}

export async function updateAdminProfile(
  userId: string,
  updates: { name?: string; avatar?: string }
): Promise<AdminProfile> {
  const { data, error } = await supabase
    .from("profiles")
    .update({
      name: updates.name,
      avatar: updates.avatar,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("is_hermes", true)
    .select("id, name, avatar")
    .single();

  if (error) {
    throw new Error(`Failed to update profile: ${error.message}`);
  }

  return {
    id: data.id,
    userId,
    name: data.name,
    avatar: data.avatar,
  };
}
