"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { getAllProfiles } from "@/lib/supabase/db";
import type { Profile } from "@/lib/supabase/types";
import { formatLocalTime } from "@/lib/utils";
import { Github, Linkedin, Mail, MapPin, Twitter, UserPlus } from "lucide-react";
import Image from "next/image";
import posthog from "posthog-js";
import { useEffect, useState } from "react";



function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.charAt(0).toUpperCase();
}

interface TeamMemberCardProps {
  profile: Profile;
}



function TeamMemberCard({ profile }: TeamMemberCardProps) {
  const setCurrentTime = () => formatLocalTime({
    timezone: profile.timezone ?? undefined
  })

  const [localTime, setLocalTime] = useState(() => setCurrentTime());

  useEffect(() => {
    const interval = setInterval(() => {
      setLocalTime(setCurrentTime());
    }, 60000);

    return () => clearInterval(interval);
  }, [profile.timezone]);

  const hasAnySocialLink = profile.linkedin_url ?? profile.github_url ?? profile.twitter_url;

  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          {/* Avatar */}
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center flex-shrink-0 overflow-hidden">
            {profile.avatar ? (
              <Image
                src={profile.avatar}
                alt={profile.name}
                width={64}
                height={64}
                className="object-cover w-full h-full"
              />
            ) : (
              <span className="text-white font-semibold text-xl">
                {getInitials(profile.name)}
              </span>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg text-foreground truncate">
              {profile.name}
            </h3>
            {profile.role && (
              <p className="text-sm text-muted-foreground">{profile.role}</p>
            )}
            {(profile.location ?? localTime) && (
              <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                {profile.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {profile.location}
                  </span>
                )}
                {profile.location && localTime && <span>·</span>}
                {localTime && <span>{localTime} local</span>}
              </div>
            )}
          </div>
        </div>

        {/* Social Links & Contact */}
        {(hasAnySocialLink || profile.email) && (
          <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border">
            {profile.linkedin_url && (
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="h-9 w-9 p-0"
              >
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="LinkedIn"
                >
                  <Linkedin className="h-4 w-4" />
                </a>
              </Button>
            )}
            {profile.github_url && (
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="h-9 w-9 p-0"
              >
                <a
                  href={profile.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="GitHub"
                >
                  <Github className="h-4 w-4" />
                </a>
              </Button>
            )}
            {profile.twitter_url && (
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="h-9 w-9 p-0"
              >
                <a
                  href={profile.twitter_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Twitter/X"
                >
                  <Twitter className="h-4 w-4" />
                </a>
              </Button>
            )}
            {profile.email && (
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="h-9 w-9 p-0 ml-auto"
              >
                <a
                  href={`mailto:${profile.email}`}
                  title="Send Email"
                >
                  <Mail className="h-4 w-4" />
                </a>
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function TeamPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleInvite = () => {
    toast({
      title: "Coming soon!",
      description: "Team invitations will be available in a future update.",
    });
  };

  useEffect(() => {
    async function loadProfiles() {
      try {
        const data = await getAllProfiles();
        setProfiles(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load team";
        setError(message);
        posthog.captureException(err, {
          action: "load team profiles",
          route: "team",
          routeGroup: "main",
        });
      } finally {
        setLoading(false);
      }
    }

    void loadProfiles();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-emerald-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-red-600 dark:text-red-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold font-serif text-foreground">Team</h1>
          <p className="text-muted-foreground mt-1">
            Meet the founders building the future
          </p>
        </div>
        <Button
          onClick={handleInvite}
          className="bg-emerald-600 hover:bg-emerald-700 gap-2"
        >
          <UserPlus className="h-4 w-4" />
          Invite team member
        </Button>
      </div>

      {profiles.length === 0 ? (
        <div className="text-center py-12 bg-card border border-border rounded-2xl">
          <p className="text-muted-foreground">No team members yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            Team members will appear here once they complete their profiles
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {profiles.map((profile) => (
            <TeamMemberCard key={profile.id} profile={profile} />
          ))}
        </div>
      )}
    </div>
  );
}
