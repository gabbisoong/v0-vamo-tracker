"use client";

import { AppInitializer } from "@/components/app-initializer";
import { AuthGuard } from "@/components/auth-guard";
import { HelpButton } from "@/components/help-button";
import { OnboardingModal } from "@/components/onboarding-modal";
import { SidebarNav } from "@/components/sidebar-nav";
import { Toaster } from "@/components/ui/toaster";
import { WorkspaceProvider } from "@/hooks/useWorkspace";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <WorkspaceProvider>
        <AppInitializer>
          <SidebarNav />
          <main className="ml-64">{children}</main>
          <Toaster />
          <HelpButton />
          <OnboardingModal />
        </AppInitializer>
      </WorkspaceProvider>
    </AuthGuard>
  );
}
