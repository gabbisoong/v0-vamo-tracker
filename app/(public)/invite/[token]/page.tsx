"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { acceptWorkspaceInvitation, getInvitationByToken } from "@/lib/supabase/db";
import type { Workspace, WorkspaceInvitation } from "@/lib/supabase/types";
import { AlertCircle, CheckCircle, Loader2, Users } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import posthog from "posthog-js";
import { useEffect, useState } from "react";

type InviteStatus = "loading" | "valid" | "invalid" | "accepting" | "accepted" | "error";

interface InviteData {
  invitation: WorkspaceInvitation & { workspaces: Workspace };
}

export default function InvitePage() {
  const params = useParams();
  const token = params.token as string;
  const router = useRouter();
  const { user, loading: authLoading, sendMagicLink } = useAuth();

  const [status, setStatus] = useState<InviteStatus>("loading");
  const [inviteData, setInviteData] = useState<InviteData | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Magic link flow state
  const [email, setEmail] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    async function loadInvitation() {
      try {
        const invitation = await getInvitationByToken(token);

        if (!invitation) {
          setStatus("invalid");
          return;
        }

        setInviteData({ invitation });
        setStatus("valid");
      } catch (err) {
        setStatus("error");
        setError(err instanceof Error ? err.message : "Failed to load invitation");
        posthog.captureException(err, {
          action: "load invitation",
          token,
        });
      }
    }

    void loadInvitation();
  }, [token]);

  // Auto-accept for logged-in users when they visit the page
  useEffect(() => {
    async function handleLoggedInUser() {
      if (authLoading || status !== "valid" || !user || !inviteData) return;

      setStatus("accepting");

      try {
        await acceptWorkspaceInvitation(token, user.id);
        setStatus("accepted");

        posthog.capture("workspace_invitation_accepted", {
          workspace_id: inviteData.invitation.workspace_id,
          workspace_name: inviteData.invitation.workspaces.name,
        });

        // Redirect to dashboard after short delay
        setTimeout(() => {
          router.push("/dashboard");
        }, 2000);
      } catch (err) {
        setStatus("error");
        setError(err instanceof Error ? err.message : "Failed to accept invitation");
        posthog.captureException(err, {
          action: "accept invitation",
          token,
        });
      }
    }

    void handleLoggedInUser();
  }, [authLoading, status, user, inviteData, token, router]);

  const handleSendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) return;

    setIsSubmitting(true);

    // Store invite token so the callback knows to accept the invitation
    sessionStorage.setItem("pendingInviteToken", token);

    const result = await sendMagicLink(email.trim());

    setIsSubmitting(false);

    if (result.success) {
      setEmailSent(true);
      posthog.capture("invite_magic_link_sent", {
        workspace_id: inviteData?.invitation.workspace_id,
      });
    } else {
      setError(result.error ?? "Failed to send magic link");
    }
  };

  // Loading state
  if (status === "loading" || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-secondary/20">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
          <p className="text-sm text-muted-foreground">Loading invitation...</p>
        </div>
      </div>
    );
  }

  // Invalid or expired invitation
  if (status === "invalid") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-secondary/20 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
            <CardTitle className="text-2xl font-serif">Invalid invitation</CardTitle>
            <CardDescription className="text-base">
              This invitation link is invalid or has expired.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/signup" className="block">
              <Button className="w-full bg-emerald-600 hover:bg-emerald-700">
                Sign up for Vamo
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (status === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-secondary/20 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
            <CardTitle className="text-2xl font-serif">Something went wrong</CardTitle>
            <CardDescription className="text-base">
              {error ?? "An unexpected error occurred."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              className="w-full"
              variant="outline"
              onClick={() => window.location.reload()}
            >
              Try again
            </Button>
            <Link href="/signup" className="block">
              <Button className="w-full bg-emerald-600 hover:bg-emerald-700">
                Sign up instead
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Accepting invitation (logged-in user)
  if (status === "accepting") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-secondary/20">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
          <p className="text-sm text-muted-foreground">Joining workspace...</p>
        </div>
      </div>
    );
  }

  // Successfully accepted
  if (status === "accepted") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-secondary/20 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
              <CheckCircle className="h-8 w-8 text-emerald-600" />
            </div>
            <CardTitle className="text-2xl font-serif">Welcome to the team!</CardTitle>
            <CardDescription className="text-base">
              You&apos;ve joined {inviteData?.invitation.workspaces.name}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground text-center">
              Redirecting to dashboard...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Email sent confirmation
  if (emailSent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-secondary/20 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
              <CheckCircle className="h-8 w-8 text-emerald-600" />
            </div>
            <CardTitle className="text-2xl font-serif">Check your email</CardTitle>
            <CardDescription className="text-base">
              We sent a magic link to <strong>{email}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground text-center">
              Click the link in your email to sign in and join{" "}
              <strong>{inviteData?.invitation.workspaces.name}</strong>.
            </p>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => {
                setEmailSent(false);
                setEmail("");
              }}
            >
              Use a different email
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Valid invitation - show sign up/sign in options
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-secondary/20">
      <header className="p-4">
        <Link
          href="/"
          className="text-2xl font-bold font-serif text-foreground hover:text-emerald-600 transition-colors"
        >
          Vamo
        </Link>
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
              <Users className="h-8 w-8 text-emerald-600" />
            </div>
            <CardTitle className="text-2xl font-serif">
              Join {inviteData?.invitation.workspaces.name}
            </CardTitle>
            <CardDescription className="text-base">
              You&apos;ve been invited to join a workspace on Vamo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSendMagicLink} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  required
                  disabled={isSubmitting}
                />
              </div>

              {error && (
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              )}

              <Button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700"
                disabled={isSubmitting || !email.trim()}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Accept invitation"
                )}
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                We&apos;ll send you a magic link to sign in and join the workspace.
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
