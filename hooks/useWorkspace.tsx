"use client";

import { supabase } from "@/lib/supabase/client";
import {
  createWorkspaceInvitation,
  deleteWorkspaceInvitation,
  getUserWorkspace,
  getWorkspaceInvitations,
  getWorkspaceMembers,
  removeMemberFromWorkspace,
  updateWorkspace,
} from "@/lib/supabase/db";
import type {
  Workspace,
  WorkspaceInvitation,
  WorkspaceMember,
  WorkspaceMemberWithProfile
} from "@/lib/supabase/types";
import posthog from "posthog-js";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "./useAuth";

interface WorkspaceContextType {
  workspace: Workspace | null;
  membership: WorkspaceMember | null;
  members: WorkspaceMemberWithProfile[];
  invitations: WorkspaceInvitation[];
  isOwner: boolean;
  loading: boolean;
  error: string | null;
  refreshWorkspace: () => Promise<void>;
  updateWorkspaceName: (name: string) => Promise<void>;
  inviteMember: (email: string) => Promise<{ success: boolean; error?: string; invitation?: WorkspaceInvitation }>;
  removeMember: (userId: string) => Promise<void>;
  cancelInvitation: (invitationId: string) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { user } = useAuth();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [membership, setMembership] = useState<WorkspaceMember | null>(null);
  const [members, setMembers] = useState<WorkspaceMemberWithProfile[]>([]);
  const [invitations, setInvitations] = useState<WorkspaceInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isOwner = membership?.role === "owner";

  const loadWorkspace = useCallback(async () => {
    if (!user) {
      setWorkspace(null);
      setMembership(null);
      setMembers([]);
      setInvitations([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const workspaceData = await getUserWorkspace(user.id);

      if (!workspaceData) {
        setWorkspace(null);
        setMembership(null);
        setMembers([]);
        setInvitations([]);
        setLoading(false);
        return;
      }

      setWorkspace(workspaceData.workspace);
      setMembership(workspaceData.membership);

      // Fetch members and invitations in parallel
      const [membersData, invitationsData] = await Promise.all([
        getWorkspaceMembers(workspaceData.workspace.id),
        workspaceData.membership.role === "owner"
          ? getWorkspaceInvitations(workspaceData.workspace.id)
          : Promise.resolve([]),
      ]);

      setMembers(membersData);
      setInvitations(invitationsData);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load workspace";
      setError(message);
      posthog.captureException(err, {
        action: "load workspace",
        route: "useWorkspace",
        userId: user?.id,
      });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const refreshWorkspace = useCallback(async () => {
    await loadWorkspace();
  }, [loadWorkspace]);

  const updateWorkspaceName = useCallback(async (name: string) => {
    if (!workspace || !isOwner) return;

    try {
      const updated = await updateWorkspace(workspace.id, { name });
      setWorkspace(updated);

      posthog.capture("workspace_name_updated", {
        workspace_id: workspace.id,
      });
    } catch (err) {
      posthog.captureException(err, {
        action: "update workspace name",
        workspace_id: workspace.id,
      });
      throw err;
    }
  }, [workspace, isOwner]);

  const inviteMember = useCallback(async (email: string): Promise<{
    success: boolean;
    error?: string;
    invitation?: WorkspaceInvitation;
  }> => {
    if (!workspace || !user || !isOwner) {
      return { success: false, error: "Not authorized to invite members" };
    }

    try {
      const invitation = await createWorkspaceInvitation(workspace.id, email, user.id);
      setInvitations((prev) => [invitation, ...prev]);

      const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
      const inviteLink = `${baseUrl}/invite/${invitation.token}`;

      try {
        const { error } = await supabase.functions.invoke('send-email', {
          body: {
            to: email,
            subject: `You've been invited to join ${workspace.name} on Vamo`,
            html: `
              <div style="font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #059669;">You're invited!</h1>
                <p>You've been invited to join <strong>${workspace.name}</strong> on Vamo.</p>
                <p>Click the button below to accept the invitation and join the team:</p>
                <a href="${inviteLink}" style="display: inline-block; background: #059669; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin: 16px 0;">
                  Accept Invitation
                </a>
                <p style="color: #666; font-size: 14px;">Or copy this link: ${inviteLink}</p>
                <p style="color: #999; font-size: 12px;">This invitation expires in 7 days.</p>
              </div>
            `,
          }
        }) as { error?: Error };

        if (error) {
          console.warn("Failed to send invitation email:", error);
          throw(error);
        }
      } catch (emailErr) {
        // Log but don't fail - invitation is still created
        console.warn("Failed to send invitation email:", emailErr);
        posthog.captureException(emailErr, {
          action: "send invitation email",
          workspace_id: workspace.id,
          email,
        });
      }

      posthog.capture("workspace_member_invited", {
        workspace_id: workspace.id,
        invited_email: email,
      });

      return { success: true, invitation };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create invitation";
      posthog.captureException(err, {
        action: "invite member",
        workspace_id: workspace.id,
      });
      return { success: false, error: message };
    }
  }, [workspace, user, isOwner]);

  const removeMember = useCallback(async (userId: string) => {
    if (!workspace) return;

    // Can only remove if owner (unless removing self)
    if (!isOwner && userId !== user?.id) {
      throw new Error("Not authorized to remove members");
    }

    try {
      await removeMemberFromWorkspace(workspace.id, userId);
      setMembers((prev) => prev.filter((m) => m.user_id !== userId));

      posthog.capture("workspace_member_removed", {
        workspace_id: workspace.id,
        removed_user_id: userId,
        self_removal: userId === user?.id,
      });
    } catch (err) {
      posthog.captureException(err, {
        action: "remove member",
        workspace_id: workspace.id,
      });
      throw err;
    }
  }, [workspace, user, isOwner]);

  const cancelInvitation = useCallback(async (invitationId: string) => {
    if (!workspace || !isOwner) return;

    try {
      await deleteWorkspaceInvitation(invitationId);
      setInvitations((prev) => prev.filter((inv) => inv.id !== invitationId));

      posthog.capture("workspace_invitation_cancelled", {
        workspace_id: workspace.id,
        invitation_id: invitationId,
      });
    } catch (err) {
      posthog.captureException(err, {
        action: "cancel invitation",
        workspace_id: workspace.id,
      });
      throw err;
    }
  }, [workspace, isOwner]);

  return (
    <WorkspaceContext.Provider
      value={{
        workspace,
        membership,
        members,
        invitations,
        isOwner,
        loading,
        error,
        refreshWorkspace,
        updateWorkspaceName,
        inviteMember,
        removeMember,
        cancelInvitation,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextType {
  const context = useContext(WorkspaceContext);
  if (context === undefined) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }
  return context;
}
