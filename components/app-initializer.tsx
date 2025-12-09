"use client";

import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useAppStore } from "@/lib/store";

interface AppInitializerProps {
  children: React.ReactNode;
}

export function AppInitializer({ children }: AppInitializerProps) {
  const { user, loading: authLoading } = useAuth();
  const { initialize, reset, isInitialized, userId } = useAppStore();

  useEffect(() => {
    // Wait for auth to finish loading
    if (authLoading) return;

    if (user) {
      // User is logged in - initialize store if not already done for this user
      if (!isInitialized || userId !== user.id) {
        void initialize(user.id);
      }
    } else {
      // User is logged out - reset store
      if (isInitialized) {
        reset();
      }
    }
  }, [user, authLoading, initialize, reset, isInitialized, userId]);

  return <>{children}</>;
}
