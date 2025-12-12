"use client";

import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useAppStore } from "@/lib/store";

interface AppInitializerProps {
  children: React.ReactNode;
}

export function AppInitializer({ children }: AppInitializerProps) {
  const { user, loading: authLoading } = useAuth();
  const { workspace, loading: workspaceLoading } = useWorkspace();
  const { initialize, reset, setWorkspaceId, isInitialized, userId, workspaceId } = useAppStore();

  useEffect(() => {
    // Wait for auth and workspace to finish loading
    if (authLoading || workspaceLoading) return;

    if (user) {
      // Initialize store if not initialized or user changed
      if (!isInitialized || userId !== user.id) {
        void initialize(user.id, workspace?.id ?? null);
      }
      // Update workspace ID if it changed after initialization
      else if (workspace?.id !== workspaceId) {
        setWorkspaceId(workspace?.id ?? null);
      }
    } else {
      // User is logged out - reset store
      if (isInitialized) {
        reset();
      }
    }
  }, [user, authLoading, workspace, workspaceLoading, initialize, reset, setWorkspaceId, isInitialized, userId, workspaceId]);

  return <>{children}</>;
}
