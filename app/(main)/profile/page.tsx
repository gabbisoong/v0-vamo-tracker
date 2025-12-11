"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { getProfile, updateProfile } from "@/lib/supabase/db";
import { uploadAvatar } from "@/lib/supabase/storage";
import type { Profile } from "@/lib/supabase/types";
import { ArrowLeft, Camera, Github, Linkedin, MapPin, Twitter } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import posthog from "posthog-js";
import { useEffect, useRef, useState } from "react";

// Common timezone options
const TIMEZONE_OPTIONS = [
  { value: "", label: "Select timezone..." },
  { value: "America/New_York", label: "Eastern Time (ET)" },
  { value: "America/Chicago", label: "Central Time (CT)" },
  { value: "America/Denver", label: "Mountain Time (MT)" },
  { value: "America/Los_Angeles", label: "Pacific Time (PT)" },
  { value: "America/Anchorage", label: "Alaska Time (AKT)" },
  { value: "Pacific/Honolulu", label: "Hawaii Time (HT)" },
  { value: "Europe/London", label: "London (GMT/BST)" },
  { value: "Europe/Paris", label: "Central Europe (CET)" },
  { value: "Europe/Berlin", label: "Berlin (CET)" },
  { value: "Asia/Tokyo", label: "Tokyo (JST)" },
  { value: "Asia/Shanghai", label: "Shanghai (CST)" },
  { value: "Asia/Singapore", label: "Singapore (SGT)" },
  { value: "Asia/Dubai", label: "Dubai (GST)" },
  { value: "Australia/Sydney", label: "Sydney (AEST)" },
];

export default function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Basic info
  const [name, setName] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Team info
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [timezone, setTimezone] = useState("");

  // Social links
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [twitterUrl, setTwitterUrl] = useState("");

  const userEmail = user?.email ?? "";

  useEffect(() => {
    async function loadProfile() {
      if (!user) return;

      try {
        const data = await getProfile(user.id);
        setProfile(data);
        setName(data?.name ?? "");
        setRole(data?.role ?? "");
        setLocation(data?.location ?? "");
        setTimezone(data?.timezone ?? "");
        setLinkedinUrl(data?.linkedin_url ?? "");
        setGithubUrl(data?.github_url ?? "");
        setTwitterUrl(data?.twitter_url ?? "");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load profile");
        posthog.captureException(err, {
          action: 'load profile',
          route: 'profile',
          routeGroup: 'main'
        })
      } finally {
        setLoading(false);
      }
    }

    void loadProfile();
  }, [user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be less than 5MB");
      return;
    }

    setError(null);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      let avatarUrl = profile?.avatar ?? undefined;

      if (avatarFile) {
        avatarUrl = await uploadAvatar(user.id, avatarFile);
      }

      const updated = await updateProfile(user.id, {
        name: name || undefined,
        avatar: avatarUrl,
        role: role || undefined,
        location: location || undefined,
        timezone: timezone || undefined,
        linkedin_url: linkedinUrl || undefined,
        github_url: githubUrl || undefined,
        twitter_url: twitterUrl || undefined,
      });

      setProfile(updated);
      setAvatarFile(null);
      setAvatarPreview(null);
      setSuccess(true);

      // Track profile updated event
      posthog.capture("profile_updated", {
        updated_name: !!name,
        updated_avatar: !!avatarFile,
        updated_role: !!role,
        updated_location: !!location,
        updated_timezone: !!timezone,
        updated_social_links: !!(linkedinUrl || githubUrl || twitterUrl),
      });

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");

      posthog.captureException(err, {
        action: 'update profile',
        route: 'profile',
        routeGroup: 'main',
        user
      })
    } finally {
      setSaving(false);
    }
  };

  const displayName = name || profile?.name || userEmail.split("@")[0] || "User";
  const displayAvatar = avatarPreview ?? profile?.avatar ?? null;

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-emerald-500" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-serif">Edit Profile</CardTitle>
          <CardDescription>
            Update your profile info, social links, and team visibility
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar Upload */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <div className="w-24 h-24 overflow-hidden rounded-full border-2 border-border bg-muted">
                {displayAvatar ? (
                  <Image
                    width={96}
                    height={96}
                    src={displayAvatar}
                    alt="avatar"
                    className="object-cover w-full h-full"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-3xl font-semibold text-muted-foreground">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-2 bg-background rounded-full border border-border shadow-sm hover:bg-accent"
              >
                <Camera className="w-4 h-4 text-muted-foreground" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Click the camera icon to upload a new photo
            </p>
          </div>

          {/* Name Input */}
          <div className="space-y-2">
            <Label htmlFor="name">Display Name</Label>
            <Input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
            />
          </div>

          {/* Email (read-only) */}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={userEmail}
              disabled
              className="bg-muted"
            />
            <p className="text-xs text-muted-foreground">
              Email cannot be changed
            </p>
          </div>

          {/* Team Info Section */}
          <div className="pt-4 border-t border-border">
            <h3 className="text-lg font-semibold mb-4">Team Profile</h3>
            <p className="text-sm text-muted-foreground mb-4">
              This information will be visible on the Team page
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Role */}
              <div className="space-y-2">
                <Label htmlFor="role">Role / Title</Label>
                <Input
                  id="role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Product Manager"
                />
              </div>

              {/* Location */}
              <div className="space-y-2">
                <Label htmlFor="location">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    Location
                  </span>
                </Label>
                <Input
                  id="location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. New York, NY"
                />
              </div>

              {/* Timezone */}
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="timezone">Timezone</Label>
                <select
                  id="timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  {TIMEZONE_OPTIONS.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Social Links Section */}
          <div className="pt-4 border-t border-border">
            <h3 className="text-lg font-semibold mb-4">Social Links</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Add your social profiles so teammates can connect with you
            </p>

            <div className="space-y-4">
              {/* LinkedIn */}
              <div className="space-y-2">
                <Label htmlFor="linkedin">
                  <span className="flex items-center gap-1">
                    <Linkedin className="h-3 w-3" />
                    LinkedIn
                  </span>
                </Label>
                <Input
                  id="linkedin"
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/yourprofile"
                />
              </div>

              {/* GitHub */}
              <div className="space-y-2">
                <Label htmlFor="github">
                  <span className="flex items-center gap-1">
                    <Github className="h-3 w-3" />
                    GitHub
                  </span>
                </Label>
                <Input
                  id="github"
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/yourusername"
                />
              </div>

              {/* Twitter/X */}
              <div className="space-y-2">
                <Label htmlFor="twitter">
                  <span className="flex items-center gap-1">
                    <Twitter className="h-3 w-3" />
                    Twitter / X
                  </span>
                </Label>
                <Input
                  id="twitter"
                  type="url"
                  value={twitterUrl}
                  onChange={(e) => setTwitterUrl(e.target.value)}
                  placeholder="https://twitter.com/yourusername"
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          )}

          {success && (
            <p className="text-sm text-emerald-600 dark:text-emerald-400">
              Profile saved successfully!
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {saving ? "Saving..." : "Save Changes"}
            </Button>
            <Button
              variant="outline"
              asChild
            >
              <Link href="/dashboard">Cancel</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
