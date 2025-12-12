"use client";

import * as db from "@/lib/supabase/db";
import type {
  Evidence as DbEvidence,
  Lead as DbLead,
  PotentialCustomer as DbPotentialCustomer,
  EvidenceType,
  RelationshipType,
  StageType
} from "@/lib/supabase/types";
import posthog from "posthog-js";
import { create } from "zustand";

// =============================================================================
// TYPES
// =============================================================================

export interface Evidence {
  id: string;
  type: EvidenceType;
  content: string;
  date: string;
  timestamp: number;
}

export interface Lead {
  id: string;
  name: string;
  relationship: RelationshipType;
  reason: string;
  stage: StageType;
}

export interface PotentialCustomer {
  id: string;
  name: string;
  background: string;
  reason: string;
  revealed: boolean;
}

interface AppState {
  // Auth
  userId: string | null;
  isLoading: boolean;
  isInitialized: boolean;

  // Workspace
  workspaceId: string | null;

  // Challenge data
  startDate: number | null;
  streak: number;
  lastCommitDate: string | null;
  pineapples: number;

  // Evidence
  evidence: Evidence[];

  // Leads
  leads: Lead[];

  // Potential customers
  potentialCustomers: PotentialCustomer[];

  // Unlocks
  redditPageUnlocked: boolean;
  findCustomersUnlocked: boolean;
  dailyTaskCompleted: boolean;
  hasSeenOnboarding: boolean;

  // Actions
  initialize: (userId: string, workspaceId?: string | null) => Promise<void>;
  setWorkspaceId: (workspaceId: string | null) => void;
  reset: () => void;
  addEvidence: (evidence: Omit<Evidence, "id" | "timestamp">) => Promise<void>;
  addLead: (lead: Omit<Lead, "id">) => Promise<void>;
  updateLead: (id: string, updates: Partial<Lead>) => Promise<void>;
  unlockRedditPage: () => Promise<void>;
  checkAndUpdateStreak: () => void;
  revealCustomer: (id: string) => Promise<boolean>;
  addCustomerToLeads: (customerId: string) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  checkDailyTask: () => void;
  reopenOnboarding: () => Promise<void>;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Get today's date in YYYY-MM-DD format using local timezone.
 * This is important because toISOString() returns UTC which can be a different date
 * for users in negative UTC offset timezones late at night.
 */
function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function mapDbEvidenceToEvidence(dbEvidence: DbEvidence): Evidence {
  return {
    id: dbEvidence.id,
    type: dbEvidence.type,
    content: dbEvidence.content,
    date: dbEvidence.date,
    timestamp: new Date(dbEvidence.timestamp).getTime(),
  };
}

function mapDbLeadToLead(dbLead: DbLead): Lead {
  return {
    id: dbLead.id,
    name: dbLead.name,
    relationship: dbLead.relationship,
    reason: dbLead.reason ?? "",
    stage: dbLead.stage,
  };
}

function mapDbCustomerToCustomer(
  dbCustomer: DbPotentialCustomer,
  revealedIds: string[]
): PotentialCustomer {
  return {
    id: dbCustomer.id,
    name: dbCustomer.name,
    background: dbCustomer.background ?? "",
    reason: dbCustomer.reason ?? "",
    revealed: revealedIds.includes(dbCustomer.id),
  };
}

// =============================================================================
// INITIAL STATE
// =============================================================================

const initialState = {
  userId: null,
  isLoading: false,
  isInitialized: false,
  workspaceId: null,
  startDate: null,
  streak: 0,
  lastCommitDate: null,
  pineapples: 0,
  evidence: [],
  leads: [],
  potentialCustomers: [],
  redditPageUnlocked: false,
  findCustomersUnlocked: false,
  dailyTaskCompleted: false,
  hasSeenOnboarding: false,
};

// =============================================================================
// STORE
// =============================================================================

export const useAppStore = create<AppState>()((set, get) => ({
  ...initialState,

  initialize: async (userId: string, workspaceId?: string | null) => {
    set({ isLoading: true, userId, workspaceId: workspaceId ?? null });

    try {
      let data = await db.fetchAllUserData(userId);

      if (!data.stats) {
        const newStats = await db.updateUserStats(userId, {});
        data = { ...data, stats: newStats };
      }

      // Map database data to store format
      const evidence = data.evidence.map(mapDbEvidenceToEvidence);
      const leads = data.leads.map(mapDbLeadToLead);
      const potentialCustomers = data.potentialCustomers.map((c) =>
        mapDbCustomerToCustomer(c, data.revealedCustomerIds)
      );

      // Calculate dailyTaskCompleted based on last commit date
      // DB stores DATE as "YYYY-MM-DD", so we need to compare in that format
      const today = getLocalDateString();
      const lastCommitDate = data.stats?.last_commit_date ?? null;
      const dailyTaskCompleted = lastCommitDate === today;

      set({
        isLoading: false,
        isInitialized: true,
        startDate: data.stats?.created_at
          ? new Date(data.stats.created_at).getTime()
          : Date.now(),
        streak: data.stats?.streak ?? 0,
        lastCommitDate,
        pineapples: data.stats?.pineapples ?? 0,
        evidence,
        leads,
        potentialCustomers,
        redditPageUnlocked: data.stats?.reddit_page_unlocked ?? false,
        findCustomersUnlocked: data.stats?.find_customers_unlocked ?? false,
        dailyTaskCompleted,
        hasSeenOnboarding: data.stats?.has_seen_onboarding ?? false,
      });
    } catch (error) {
      console.error("Failed to initialize store:", error);

      posthog.captureException(error);

      set({ isLoading: false, isInitialized: true });
    }
  },

  reset: () => {
    set(initialState);
  },

  setWorkspaceId: (workspaceId: string | null) => {
    set({ workspaceId });
  },

  addEvidence: async (evidence) => {
    const state = get();
    if (!state.userId) return;

    // Use local date format "YYYY-MM-DD" to match DB DATE type
    const today = getLocalDateString();
    const alreadyCommittedToday = state.lastCommitDate === today;

    // Calculate rewards
    const pineappleReward = alreadyCommittedToday ? 2 : 12;
    const newStreak = alreadyCommittedToday ? state.streak : state.streak + 1;
    const newPineapples = state.pineapples + pineappleReward;
    const findCustomersUnlocked = newStreak >= 10 || state.findCustomersUnlocked;

    try {
      // Add evidence to database (with workspace_id if available)
      const dbEvidence = await db.addEvidence(
        state.userId,
        {
          type: evidence.type,
          content: evidence.content,
          date: evidence.date,
        },
        state.workspaceId
      );

      // Update user stats in database
      await db.updateUserStats(state.userId, {
        streak: newStreak,
        last_commit_date: today,
        pineapples: newPineapples,
        find_customers_unlocked: findCustomersUnlocked,
      });

      // Update local state
      const newEvidence = mapDbEvidenceToEvidence(dbEvidence);

      // Track find_customers_unlocked if this is the first time
      if (findCustomersUnlocked && !state.findCustomersUnlocked) {
        posthog.capture("find_customers_unlocked", {
          streak_at_unlock: newStreak,
          total_evidence_count: state.evidence.length + 1,
          pineapples_at_unlock: newPineapples,
        });
      }

      set((s) => ({
        evidence: [newEvidence, ...s.evidence],
        lastCommitDate: today,
        streak: newStreak,
        pineapples: newPineapples,
        dailyTaskCompleted: true,
        findCustomersUnlocked,
      }));
    } catch (error) {
      console.error("Failed to add evidence:", error);
      posthog.captureException(error);
      throw error;
    }
  },

  addLead: async (lead) => {
    const state = get();
    if (!state.userId) return;

    try {
      const dbLead = await db.addLead(
        state.userId,
        {
          name: lead.name,
          relationship: lead.relationship,
          reason: lead.reason,
          stage: lead.stage,
        },
        state.workspaceId
      );

      const newLead = mapDbLeadToLead(dbLead);
      set((s) => ({
        leads: [...s.leads, newLead],
      }));
    } catch (error) {
      console.error("Failed to add lead:", error);
      posthog.captureException(error);
      throw error;
    }
  },

  updateLead: async (id, updates) => {
    const state = get();
    if (!state.userId) return;

    try {
      await db.updateLead(id, updates);

      set((s) => ({
        leads: s.leads.map((lead) =>
          lead.id === id ? { ...lead, ...updates } : lead
        ),
      }));
    } catch (error) {
      console.error("Failed to update lead:", error);
      posthog.captureException(error);
      throw error;
    }
  },

  unlockRedditPage: async () => {
    const state = get();
    if (!state.userId || state.pineapples < 30) return;

    const newPineapples = state.pineapples - 30;

    try {
      await db.updateUserStats(state.userId, {
        pineapples: newPineapples,
        reddit_page_unlocked: true,
      });

      set({
        pineapples: newPineapples,
        redditPageUnlocked: true,
      });
    } catch (error) {
      console.error("Failed to unlock Reddit page:", error);
      posthog.captureException(error);
      throw error;
    }
  },

  checkAndUpdateStreak: () => {
    const state = get();
    // Use local date format "YYYY-MM-DD" to match DB DATE type
    const today = getLocalDateString();
    const yesterday = getLocalDateString(new Date(Date.now() - 86400000));

    if (state.lastCommitDate !== today && state.lastCommitDate !== yesterday) {
      // Streak broken - note: this doesn't update DB, just local state
      // DB will be updated on next action
      set({ streak: 0 });
    }

    if (state.lastCommitDate !== today) {
      set({ dailyTaskCompleted: false });
    }
  },

  revealCustomer: async (id) => {
    const state = get();
    const REVEAL_COST = 15;

    if (!state.userId || state.pineapples < REVEAL_COST) {
      return false;
    }

    // Check if already revealed locally to avoid unnecessary DB call
    const customer = state.potentialCustomers.find((c) => c.id === id);
    if (customer?.revealed) {
      return false;
    }

    try {
      // Try to add reveal to database - returns false if already revealed
      const wasNewReveal = await db.addReveal(state.userId, id);

      if (!wasNewReveal) {
        // Already revealed (duplicate) - don't charge pineapples, just update local state
        set((s) => ({
          potentialCustomers: s.potentialCustomers.map((c) =>
            c.id === id ? { ...c, revealed: true } : c
          ),
        }));
        return false;
      }

      // New reveal - deduct pineapples
      const newPineapples = state.pineapples - REVEAL_COST;

      // Update pineapples in database
      await db.updateUserStats(state.userId, {
        pineapples: newPineapples,
      });

      // Update local state
      set((s) => ({
        pineapples: newPineapples,
        potentialCustomers: s.potentialCustomers.map((c) =>
          c.id === id ? { ...c, revealed: true } : c
        ),
      }));

      return true;
    } catch (error) {
      console.error("Failed to reveal customer:", error);
      posthog.captureException(error);
      return false;
    }
  },

  addCustomerToLeads: async (customerId) => {
    const state = get();
    if (!state.userId) return;

    const customer = state.potentialCustomers.find((c) => c.id === customerId);

    if (customer && customer.revealed) {
      try {
        const dbLead = await db.addLead(
          state.userId,
          {
            name: customer.name,
            relationship: "dont-know",
            reason: customer.reason,
            stage: "setup-call",
          },
          state.workspaceId
        );

        const newLead = mapDbLeadToLead(dbLead);
        set((s) => ({
          leads: [...s.leads, newLead],
        }));
      } catch (error) {
        console.error("Failed to add customer to leads:", error);
        posthog.captureException(error);
        throw error;
      }
    }
  },

  completeOnboarding: async () => {
    const state = get();
    if (!state.userId) return;

    try {
      await db.updateUserStats(state.userId, {
        has_seen_onboarding: true,
      });

      set({ hasSeenOnboarding: true });
    } catch (error) {
      console.error("Failed to complete onboarding:", error);
      posthog.captureException(error);
      throw error;
    }
  },

  checkDailyTask: () => {
    const state = get();
    // Use local date format "YYYY-MM-DD" to match DB DATE type
    const today = getLocalDateString();

    if (state.lastCommitDate !== today) {
      set({ dailyTaskCompleted: false });
    }
  },

  reopenOnboarding: async () => {
    const state = get();
    if (!state.userId) return;

    try {
      await db.updateUserStats(state.userId, {
        has_seen_onboarding: false,
      });

      set({ hasSeenOnboarding: false });
    } catch (error) {
      console.error("Failed to reopen onboarding:", error);
      posthog.captureException(error);
      throw error;
    }
  },
}));
