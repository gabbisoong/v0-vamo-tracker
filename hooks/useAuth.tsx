"use client";

import { supabase } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import posthog from "posthog-js";
import { createContext, useContext, useEffect, useState } from "react";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  sendMagicLink: (email: string, name?: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  isNewUser: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isNewUser, setIsNewUser] = useState(false);

  useEffect(() => {
    // Check active sessions and sets the user
    const checkUser = async (): Promise<void> => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setUser(session?.user ?? null);

        // Check if this is a new user based on auth metadata
        if (session?.user && session.user.created_at) {
          const createdAt = new Date(session.user.created_at);
          const now = new Date();
          const hoursSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
          setIsNewUser(hoursSinceCreation < 24);
        }
      } catch (err) {
        // Silently handle errors in production
        posthog.captureException(err, {
          action: 'authenticate user',
          route: 'useAuth',
          routeGroup: 'main',
          user,
          isNewUser,
        })
      } finally {
        setLoading(false);
      }
    };

    void checkUser();

    // Listen for changes on auth state (logged in, signed out, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);

      if (event === 'SIGNED_IN' && session?.user) {
        // Check if this is a new user based on auth metadata
        if (session.user.created_at) {
          const createdAt = new Date(session.user.created_at);
          const now = new Date();
          const hoursSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
          setIsNewUser(hoursSinceCreation < 24);
        }

        // Identify user in PostHog
        posthog.identify(session.user.id, {
          email: session.user.email,
          name: session.user.user_metadata?.full_name,
        });
      }

      if (event === 'SIGNED_OUT') {
        // Reset PostHog on sign out
        posthog.reset();
      }
    });

    return (): void => subscription.unsubscribe();
  }, []);

  const sendMagicLink = async (email: string, name?: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          // Redirect to the app after clicking the magic link
          emailRedirectTo: typeof window !== 'undefined'
            ? `${window.location.origin}/signup/callback`
            : undefined,
          // Store the name in user metadata if provided
          data: name ? { full_name: name } : undefined,
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred';

      posthog.captureException(err, {
        action: 'send magic link',
        route: 'useAuth',
        routeGroup: 'main'
      })

      return { success: false, error: message };
    }
  };

  const signOut = async (): Promise<void> => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ user, loading, sendMagicLink, signOut, isNewUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
