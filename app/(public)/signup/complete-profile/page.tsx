"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { updateProfile, acceptWorkspaceInvitation } from "@/lib/supabase/db";
import { uploadAvatar } from "@/lib/supabase/storage";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import posthog from "posthog-js";
import { useEffect, useState } from "react";

export default function CompleteProfilePage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [status, setStatus] = useState("Setting up your profile...");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function completeProfile() {
      if (authLoading) return;

      if (!user) {
        // Not authenticated, redirect to signin page
        router.replace("/signin");
        return;
      }

      try {
        // Get pending profile data from sessionStorage
        const pendingName = sessionStorage.getItem("pendingName");
        const pendingPhone = sessionStorage.getItem("pendingPhone");
        const pendingAvatar = sessionStorage.getItem("pendingAvatar");
        const pendingAvatarName = sessionStorage.getItem("pendingAvatarName");
        const pendingAvatarType = sessionStorage.getItem("pendingAvatarType");

        // Also check user metadata for name (fallback)
        const metadataName = (user.user_metadata as { full_name?: string } | undefined)?.full_name;
        const nameToUse = pendingName ?? metadataName;

        let avatarUrl: string | undefined;

        // Upload avatar if provided
        if (pendingAvatar && pendingAvatarName && pendingAvatarType) {
          setStatus("Uploading your avatar...");

          // Convert base64 data URL back to File
          const response = await fetch(pendingAvatar);
          const blob = await response.blob();
          const file = new File([blob], pendingAvatarName, { type: pendingAvatarType });

          avatarUrl = await uploadAvatar(user.id, file);
        }

        // Update profile with name, phone, and/or avatar
        if (nameToUse || pendingPhone || avatarUrl) {
          setStatus("Saving your profile...");
          await updateProfile(user.id, {
            name: nameToUse ?? undefined,
            phone: pendingPhone ?? undefined,
            avatar: avatarUrl,
          });
        }

        // Handle pending invitation (for existing users clicking invite link)
        const pendingInviteToken = sessionStorage.getItem("pendingInviteToken");
        if (pendingInviteToken) {
          setStatus("Joining workspace...");
          try {
            const result = await acceptWorkspaceInvitation(pendingInviteToken, user.id);
            posthog.capture("workspace_invitation_accepted", {
              workspace_id: result.workspace.id,
              workspace_name: result.workspace.name,
            });
          } catch (inviteErr) {
            // Invitation might already be accepted by the DB trigger for new users
            // or might be invalid - either way, continue to dashboard
            console.warn("Could not accept invitation:", inviteErr);
          }
        }

        // Clear sessionStorage
        sessionStorage.removeItem("pendingName");
        sessionStorage.removeItem("pendingPhone");
        sessionStorage.removeItem("pendingAvatar");
        sessionStorage.removeItem("pendingAvatarName");
        sessionStorage.removeItem("pendingAvatarType");
        sessionStorage.removeItem("pendingInviteToken");

        // Track profile completion event
        posthog.capture("profile_completed", {
          has_name: !!nameToUse,
          has_phone: !!pendingPhone,
          has_avatar: !!avatarUrl,
          had_invite: !!pendingInviteToken,
        });

        // Redirect to dashboard
        router.replace("/dashboard");
      } catch (err) {
        console.error("Failed to complete profile:", err);
        setError(err instanceof Error ? err.message : "Failed to complete profile setup");

        // Track error
        posthog.captureException(err, {
          action: 'complete profile',
          routeGroup: 'public'
        });

        // Still redirect to dashboard after a delay even if there's an error
        setTimeout(() => {
          router.replace("/dashboard");
        }, 3000);
      }
    }

    void completeProfile();
  }, [user, authLoading, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-secondary/20 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
            <Loader2 className="h-8 w-8 text-emerald-600 animate-spin" />
          </div>
          <CardTitle className="text-2xl font-serif">
            {error ? "Oops!" : "Almost there..."}
          </CardTitle>
          <CardDescription className="text-base">
            {error ?? status}
          </CardDescription>
        </CardHeader>
        {error && (
          <CardContent>
            <p className="text-sm text-muted-foreground text-center">
              Redirecting you to the app...
            </p>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
