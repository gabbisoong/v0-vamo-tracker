"use client";

import { InviteMemberModal } from "@/components/invite-member-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useWorkspace } from "@/hooks/useWorkspace";
import { Crown, Loader2, Mail, Pencil, Trash2, UserMinus, UserPlus, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.charAt(0).toUpperCase();
}

export default function WorkspaceSettingsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const {
    workspace,
    members,
    invitations,
    isOwner,
    loading,
    updateWorkspaceName,
    removeMember,
    cancelInvitation,
  } = useWorkspace();

  const [isEditing, setIsEditing] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [cancellingInvitationId, setCancellingInvitationId] = useState<string | null>(null);

  useEffect(() => {
    if (workspace) {
      setWorkspaceName(workspace.name);
    }
  }, [workspace]);

  // Redirect non-owners
  useEffect(() => {
    if (!loading && !isOwner) {
      router.replace("/team");
    }
  }, [loading, isOwner, router]);

  const handleSaveName = async () => {
    if (!workspaceName.trim() || workspaceName.trim() === workspace?.name) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      await updateWorkspaceName(workspaceName.trim());
      toast({
        title: "Workspace updated",
        description: "Workspace name has been changed.",
      });
      setIsEditing(false);
    } catch {
      toast({
        title: "Failed to update",
        description: "Could not update workspace name. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveMember = async (memberId: string, memberUserId: string) => {
    if (memberUserId === user?.id) {
      toast({
        title: "Cannot remove yourself",
        description: "You cannot remove yourself as the workspace owner.",
        variant: "destructive",
      });
      return;
    }

    setRemovingMemberId(memberId);
    try {
      await removeMember(memberUserId);
      toast({
        title: "Member removed",
        description: "Team member has been removed from the workspace.",
      });
    } catch {
      toast({
        title: "Failed to remove",
        description: "Could not remove team member. Please try again.",
        variant: "destructive",
      });
    } finally {
      setRemovingMemberId(null);
    }
  };

  const handleCancelInvitation = async (invitationId: string) => {
    setCancellingInvitationId(invitationId);
    try {
      await cancelInvitation(invitationId);
      toast({
        title: "Invitation cancelled",
        description: "The invitation has been cancelled.",
      });
    } catch {
      toast({
        title: "Failed to cancel",
        description: "Could not cancel invitation. Please try again.",
        variant: "destructive",
      });
    } finally {
      setCancellingInvitationId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!isOwner || !workspace) {
    return null;
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-serif text-foreground">Workspace Settings</h1>
        <p className="text-muted-foreground mt-1">
          Manage your workspace and team members
        </p>
      </div>

      {/* Workspace Name */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Workspace Name</CardTitle>
          <CardDescription>
            The name of your workspace visible to all team members
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <div className="flex gap-2">
              <Input
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                placeholder="Workspace name"
                disabled={isSaving}
                autoFocus
              />
              <Button
                onClick={handleSaveName}
                disabled={isSaving || !workspaceName.trim()}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setWorkspaceName(workspace.name);
                  setIsEditing(false);
                }}
                disabled={isSaving}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-lg font-medium">{workspace.name}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsEditing(true)}
                className="gap-1"
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Team Members */}
      <Card className="mb-6">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Team Members</CardTitle>
            <CardDescription>
              People who have access to this workspace
            </CardDescription>
          </div>
          <Button
            onClick={() => setInviteModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 gap-2"
          >
            <UserPlus className="h-4 w-4" />
            Invite
          </Button>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border">
            {members.map((member) => {
              console.log({member, user})
              const profile = member.profiles; // @TODO - member.profiles is not present
              const isCurrentUser = member.user_id === user?.id;

              return (
                <div
                  key={member.id}
                  className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {profile?.avatar ? (
                      <Image
                        src={profile.avatar}
                        alt={profile.name ?? "Member"}
                        width={40}
                        height={40}
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <span className="text-white font-semibold text-sm">
                        {getInitials(profile?.name ?? "?")}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground truncate">
                        {profile?.name ?? "Unknown"}
                      </span>
                      {member.role === "owner" && (
                        <Crown className="h-4 w-4 text-amber-500" />
                      )}
                      {isCurrentUser && (
                        <span className="text-xs text-muted-foreground">(you)</span>
                      )}
                    </div>
                    {/* <p className="text-sm text-muted-foreground truncate">
                      {profile?.email ?? "No email"}
                    </p> */}
                  </div>
                  {!isCurrentUser && member.role !== "owner" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveMember(member.id, member.user_id)}
                      disabled={removingMemberId === member.id}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/50"
                    >
                      {removingMemberId === member.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserMinus className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Pending Invitations */}
      {invitations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Invitations</CardTitle>
            <CardDescription>
              Invitations waiting to be accepted
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              {invitations.map((invitation) => (
                <div
                  key={invitation.id}
                  className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                    <Mail className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {invitation.email}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Expires {new Date(invitation.expires_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCancelInvitation(invitation.id)}
                    disabled={cancellingInvitationId === invitation.id}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {cancellingInvitationId === invitation.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <InviteMemberModal
        open={inviteModalOpen}
        onOpenChange={setInviteModalOpen}
      />
    </div>
  );
}
