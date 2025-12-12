"use client";

import { useAuth } from "@/hooks/useAuth";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useAppStore } from "@/lib/store";
import { getProfile } from "@/lib/supabase/db";
import type { Profile } from "@/lib/supabase/types";
import { BookOpen, Building2, Home, Library, LogOut, Search, Settings, Users, UsersRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import posthog from "posthog-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { CountdownTimer } from "./countdown-timer";
import { PineappleCounter } from "./pineapple-counter";
import { StreakCounter } from "./streak-counter";

const navItems = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/diary", label: "Diary", icon: BookOpen },
  { href: "/library", label: "Library", icon: Library },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/team", label: "Team", icon: UsersRound },
  { href: "/find-customers", label: "Find Customers", icon: Search, requiresUnlock: true },
];

export function SidebarNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { findCustomersUnlocked, checkAndUpdateStreak, isInitialized, reset } = useAppStore();
  const { user, signOut } = useAuth();
  const { workspace, isOwner } = useWorkspace();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isInitialized) {
      checkAndUpdateStreak();
    }
  }, [checkAndUpdateStreak, isInitialized]);

  // Load user profile for avatar
  useEffect(() => {
    async function loadProfile() {
      if (!user) return;
      try {
        const data = await getProfile(user.id);
        setProfile(data);
      } catch (err) {
        // Silently fail - profile may not exist yet
        posthog.captureException(err, {
          action: 'load profile',
          component: 'sidebar-nav',
          routeGroup: 'main'
        })
      }
    }
    void loadProfile();
  }, [user]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSignOut = useCallback(async () => {
    setIsSigningOut(true);
    try {
      await signOut();
      reset(); // Clear local store state
      router.push("/");
    } catch (error) {
      console.error("Failed to sign out:", error);
      posthog.captureException(error, {
          action: 'sign out',
          component: 'sidebar-nav',
          routeGroup: 'main'
        })
    } finally {
      setIsSigningOut(false);
      setIsDropdownOpen(false);
    }
  }, [signOut, reset, router]);

  // Get user display name from profile, metadata, or fallback to email prefix
  const userMetadata = user?.user_metadata as { full_name?: string } | undefined;
  const userDisplayName = profile?.name ?? userMetadata?.full_name ?? user?.email?.split("@")[0] ?? "Founder";
  const userEmail = user?.email ?? "";
  const userAvatar = profile?.avatar ?? null;

  // Get initials for avatar fallback (Google-style)
  const getInitials = (name: string): string => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  };

  const avatarInitials = getInitials(userDisplayName);

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-card border-r border-border flex flex-col">
      {/* Logo & Workspace */}
      <div className="p-6 border-b border-border">
        <Link href="/dashboard" className="text-3xl font-bold font-serif text-foreground">
          Vamo
        </Link>
        <p className="text-xs text-muted-foreground mt-1">100 Days to $100K</p>

        {workspace && (
          <div className="mt-4 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <span className="text-sm text-foreground truncate">{workspace.name}</span>
            {isOwner && (
              <Link
                href="/workspace/settings"
                className="ml-auto p-1 text-muted-foreground hover:text-foreground transition-colors"
                title="Workspace Settings"
              >
                <Settings className="h-4 w-4" />
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          const isLocked = item.requiresUnlock && !findCustomersUnlocked;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-100"
                  : isLocked
                    ? "text-muted-foreground/50 opacity-75"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.label}
              {isLocked && <span className="ml-auto text-xs bg-muted px-2 py-0.5 rounded-full">🔒</span>}
            </Link>
          );
        })}
      </nav>

      {/* Stats Section */}
      <div className="p-4 space-y-3 border-t border-border">
        <CountdownTimer />
        <StreakCounter />
        <PineappleCounter />
      </div>

      {/* User Profile with Drop-up Menu */}
      <div className="p-4 border-t border-border relative" ref={dropdownRef}>
        {/* Drop-up Menu */}
        {isDropdownOpen && (
          <div className="absolute bottom-full left-4 right-4 mb-2 bg-popover border border-border rounded-lg shadow-lg overflow-hidden z-50">
            <Link
              href="/profile"
              onClick={() => setIsDropdownOpen(false)}
              className="flex items-center gap-2 px-4 py-3 text-sm text-foreground hover:bg-accent transition-colors"
            >
              <Settings className="h-4 w-4" />
              Edit Profile
            </Link>
            <div className="border-t border-border" />
            <button
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="flex items-center gap-2 px-4 py-3 text-sm w-full text-left text-red-600 dark:text-red-400 hover:bg-accent transition-colors disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
              {isSigningOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        )}

        {/* User Profile Button */}
        <button
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="flex items-center gap-3 px-3 py-2 w-full rounded-lg hover:bg-accent/50 transition-colors text-left"
        >
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center flex-shrink-0 overflow-hidden">
            {userAvatar ? (
              <Image
                src={userAvatar}
                alt="avatar"
                width={40}
                height={40}
                className="object-cover w-full h-full"
              />
            ) : (
              <span className="text-white font-semibold text-sm">
                {avatarInitials}
              </span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-foreground truncate">{userDisplayName}</div>
            <div className="text-xs text-muted-foreground truncate">{userEmail}</div>
          </div>
        </button>
      </div>
    </aside>
  );
}
