"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

// Routes that don't require authentication (handled by (public) route group)
const PUBLIC_ROUTES = ["/signin", "/signup", "/signup/callback"];

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname.startsWith(route));

  useEffect(() => {
    if (!loading) {
      if (!user && !isPublicRoute) {
        // Not logged in and trying to access protected route
        router.push("/signin");
      } else if (user && (pathname === "/signin" || pathname === "/signup")) {
        // Logged in but on auth pages, redirect to dashboard
        router.push("/dashboard");
      }
    }
  }, [user, loading, isPublicRoute, pathname, router]);

  // Show loading spinner while checking auth
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-secondary/20">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // If not logged in and not on public route, show nothing (redirect will happen)
  if (!user && !isPublicRoute) {
    return null;
  }

  // If logged in and on auth pages, show nothing (redirect will happen)
  if (user && (pathname === "/signin" || pathname === "/signup")) {
    return null;
  }

  return <>{children}</>;
}
