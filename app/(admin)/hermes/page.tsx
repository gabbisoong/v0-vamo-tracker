"use client";

import Badge from "@/app/(admin)/hermes/components/ui/badge/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/app/(admin)/hermes/components/ui/table";
import { useSidebar } from "@/app/(admin)/hermes/context/SidebarContext";
import AppSidebar from "@/app/(admin)/hermes/layout/AppSidebar";
import Backdrop from "@/app/(admin)/hermes/layout/Backdrop";
import {
  getAdminStats,
  getPipelineStats,
  getUsers,
  type AdminStats,
  type PipelineStats,
  type UserRow
} from "@/lib/supabase/admin";
import posthog from "posthog-js";
import { useEffect, useState } from "react";

function StatCard({
  label,
  value,
  subtitle,
}: {
  label: string;
  value: number | string;
  subtitle?: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-gray-900 dark:text-white">
        {value}
      </p>
      {subtitle && (
        <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
          {subtitle}
        </p>
      )}
    </div>
  );
}

function PipelineBar({ stats }: { stats: PipelineStats[] }) {
  const total = stats.reduce((sum, s) => sum + s.count, 0);
  const stageLabels: Record<string, string> = {
    "setup-call": "Setup Call",
    discovery: "Discovery",
    demo: "Demo",
    pricing: "Pricing",
    secured: "Secured",
    "did-not-close": "Lost",
  };
  const stageColors: Record<string, string> = {
    "setup-call": "bg-gray-400",
    discovery: "bg-blue-400",
    demo: "bg-purple-400",
    pricing: "bg-yellow-400",
    secured: "bg-green-500",
    "did-not-close": "bg-red-400",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
      <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
        Sales Pipeline
      </h3>
      <div className="mt-4 flex h-4 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        {stats.map((s) =>
          s.count > 0 ? (
            <div
              key={s.stage}
              className={`${stageColors[s.stage]} transition-all`}
              style={{ width: `${(s.count / total) * 100}%` }}
              title={`${stageLabels[s.stage]}: ${s.count}`}
            />
          ) : null
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        {stats.map((s) => (
          <div key={s.stage} className="flex items-center gap-1.5 text-xs">
            <div className={`h-2 w-2 rounded-full ${stageColors[s.stage]}`} />
            <span className="text-gray-600 dark:text-gray-400">
              {stageLabels[s.stage]}: {s.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [pipeline, setPipeline] = useState<PipelineStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { isExpanded, isHovered, isMobileOpen } = useSidebar();

  // Dynamic class for main content margin based on sidebar state
  const mainContentMargin = isMobileOpen
    ? "ml-0"
    : isExpanded || isHovered
    ? "lg:ml-[290px]"
    : "lg:ml-[90px]";

  useEffect(() => {
    async function load() {
      try {
        const [s, u, p] = await Promise.all([
          getAdminStats(),
          getUsers(),
          getPipelineStats(),
        ]);
        setStats(s);
        setUsers(u);
        setPipeline(p);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
        posthog.captureException(err, {
          description: 'Admin unable to load platform stats',
        })
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700 dark:border-red-900 dark:bg-red-900/20 dark:text-red-400">
        {error}
      </div>
    );
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <>
      <AppSidebar />
      <Backdrop />
      <div className={`space-y-6 p-6 motion-reduce:transition-none transition-colors duration-400 max-w-(--breakpoint-2xl) ${mainContentMargin}`}>
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
          Admin Dashboard
        </h1>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Users" value={stats?.totalUsers ?? 0} />
          <StatCard
            label="Active Today"
            value={stats?.activeToday ?? 0}
            subtitle={`${stats?.totalUsers ? Math.round(((stats.activeToday ?? 0) / stats.totalUsers) * 100) : 0}% of users`}
          />
          <StatCard label="Total Evidence" value={stats?.totalEvidence ?? 0} />
          <StatCard
            label="Secured Customers"
            value={stats?.securedLeads ?? 0}
            subtitle="Across all users"
          />
        </div>

        <PipelineBar stats={pipeline} />

        <div className="rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
          <div className="border-b border-gray-100 px-5 py-4 dark:border-white/[0.05]">
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Users ({users.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  <TableCell
                    isHeader
                    className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                  >
                    User ID
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                  >
                    Email
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                  >
                    Streak
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                  >
                    Pineapples
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                  >
                    Last Active
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                  >
                    Status
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {users.map((user) => {
                  const isActiveToday = user.lastCommitDate === today;
                  const daysSinceActive = user.lastCommitDate
                    ? Math.floor(
                        (Date.now() - new Date(user.lastCommitDate).getTime()) /
                          (1000 * 60 * 60 * 24)
                      )
                    : null;

                  return (
                    <TableRow key={user.userId}>
                      <TableCell className="px-5 py-4 text-sm text-gray-700 dark:text-gray-300">
                        <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs dark:bg-gray-800">
                          {user.userId.slice(0, 8)}
                        </code>
                      </TableCell>
                      <TableCell className="px-5 py-4 text-sm text-gray-700 dark:text-gray-300">
                        {user.email}
                      </TableCell>
                      <TableCell className="px-5 py-4 text-sm text-gray-700 dark:text-gray-300">
                        {user.streak} days
                      </TableCell>
                      <TableCell className="px-5 py-4 text-sm text-gray-700 dark:text-gray-300">
                        {user.pineapples} 🍍
                      </TableCell>
                      <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                        {user.lastCommitDate ?? "Never"}
                      </TableCell>
                      <TableCell className="px-5 py-4">
                        <Badge
                          size="sm"
                          color={
                            isActiveToday
                              ? "success"
                              : daysSinceActive !== null && daysSinceActive <= 1
                                ? "warning"
                                : "error"
                          }
                        >
                          {isActiveToday
                            ? "Active"
                            : daysSinceActive !== null
                              ? `${daysSinceActive}d ago`
                              : "Inactive"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
                {users.length === 0 && (
                  <TableRow>
                    <TableCell
                      className="px-5 py-8 text-center text-sm text-gray-500 dark:text-gray-400"
                    >
                      No users yet
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </>
  );
}
