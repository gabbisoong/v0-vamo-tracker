"use client";

import UserInfoCard from "@/app/(admin)/hermes/components/user-profile/UserInfoCard";
import UserMetaCard from "@/app/(admin)/hermes/components/user-profile/UserMetaCard";
import { useSidebar } from "@/app/(admin)/hermes/context/SidebarContext";
import AppSidebar from "@/app/(admin)/hermes/layout/AppSidebar";
import Backdrop from "@/app/(admin)/hermes/layout/Backdrop";
import { getAdminProfile, type AdminProfile } from "@/lib/supabase/admin";
import { supabase } from "@/lib/supabase/client";
import posthog from "posthog-js";
import { useEffect, useState } from "react";

export default function Profile() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { isExpanded, isHovered, isMobileOpen } = useSidebar();

  const mainContentMargin = isMobileOpen
    ? "ml-0"
    : isExpanded || isHovered
    ? "lg:ml-[290px]"
    : "lg:ml-[90px]";

  useEffect(() => {
    async function loadProfile() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setError("Not authenticated");
          return;
        }

        setEmail(user.email ?? "");
        const adminProfile = await getAdminProfile(user.id);
        setProfile(adminProfile);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load profile");
        posthog.captureException(err, {
          action: 'load admin profile data',
          route: 'lead-management',
          routeGroup: 'admin',
        })
      } finally {
        setLoading(false);
      }
    }

    void loadProfile();
  }, []);

  const handleProfileUpdate = (updatedProfile: AdminProfile) => {
    setProfile(updatedProfile);
  };

  if (loading) {
    return (
      <>
        <AppSidebar />
        <Backdrop />
        <div className={`flex min-h-[400px] items-center justify-center ${mainContentMargin}`}>
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-500" />
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <AppSidebar />
        <Backdrop />
        <div className={`p-6 ${mainContentMargin}`}>
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700 dark:border-red-900 dark:bg-red-900/20 dark:text-red-400">
            {error}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <AppSidebar />
      <Backdrop />
      <div className={`p-6 motion-reduce:transition-none transition-colors duration-400 ${mainContentMargin}`}>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
          <h3 className="mb-5 text-lg font-semibold text-gray-800 dark:text-white/90 lg:mb-7">
            Profile
          </h3>
          <div className="space-y-6">
            <UserMetaCard
              profile={profile}
              email={email}
              onProfileUpdate={handleProfileUpdate}
            />
            <UserInfoCard
              profile={profile}
              email={email}
            />
          </div>
        </div>
      </div>
    </>
  );
}
