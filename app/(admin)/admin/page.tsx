"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Users,
  Building2,
  BedDouble,
  MessageSquareWarning,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
  Clock,
  BarChart3,
} from "lucide-react";
import { fetchAdminDashboardStats, fetchAuditLogs, fetchAllProfiles } from "@/lib/supabase-data";
import type { AuditLog, Profile } from "@/lib/types";
import { getSupabaseBrowserClient } from "@/lib/supabase-client";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalWardens: 0,
    totalBlocks: 0,
    openComplaints: 0,
    activeSOS: 0,
  });
  const [recentAudit, setRecentAudit] = useState<AuditLog[]>([]);
  const [recentProfiles, setRecentProfiles] = useState<Profile[]>([]);

  useEffect(() => {
    const load = async () => {
      const [s, audit, profiles] = await Promise.all([
        fetchAdminDashboardStats(),
        fetchAuditLogs(5),
        fetchAllProfiles(),
      ]);
      setStats(s);
      setRecentAudit(audit);
      setRecentProfiles(profiles.slice(0, 5));
    };
    void load();
  }, []);

  // Auto-refresh counts when new users register / admin edits profiles.
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const channel = supabase
      .channel("admin-dashboard-profiles")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => {
          void (async () => {
            const [s, profiles] = await Promise.all([fetchAdminDashboardStats(), fetchAllProfiles()]);
            setStats(s);
            setRecentProfiles(profiles.slice(0, 5));
          })();
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  const statCards = [
    { label: "Total Students", value: stats.totalStudents, icon: Users, color: "bg-primary/10", iconColor: "text-primary", href: "/admin/users?role=student" },
    { label: "Total Wardens", value: stats.totalWardens, icon: ShieldCheck, color: "bg-chart-2/10", iconColor: "text-chart-2", href: "/admin/users?role=warden" },
    { label: "Hostel Blocks", value: stats.totalBlocks, icon: Building2, color: "bg-chart-3/10", iconColor: "text-chart-3", href: "/admin/blocks" },
    { label: "Open Complaints", value: stats.openComplaints, icon: MessageSquareWarning, color: "bg-warning/10", iconColor: "text-warning-foreground", href: "/admin/analytics" },
    { label: "Active SOS", value: stats.activeSOS, icon: AlertTriangle, color: "bg-destructive/10", iconColor: "text-destructive", href: "/admin/analytics" },
  ];

  const quickActions = [
    { href: "/admin/users", label: "Manage Users", icon: Users, desc: "View, activate, or deactivate accounts" },
    { href: "/admin/blocks", label: "Manage Blocks", icon: Building2, desc: "CRUD hostel blocks & warden assignment" },
    { href: "/admin/rooms", label: "Manage Rooms", icon: BedDouble, desc: "Room grid, capacity & assignments" },
    { href: "/admin/sla", label: "SLA Config", icon: Clock, desc: "Set complaint resolution deadlines" },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3, desc: "Charts & CSV export" },
    { href: "/admin/audit", label: "Audit Log", icon: ClipboardList, desc: "Full action history" },
  ];

  return (
    <div className="min-h-screen">
      <AdminHeader title="Admin Dashboard" subtitle="System overview & management" />

      <div className="p-4 lg:p-6 space-y-6">
        {/* Active SOS Banner */}
        {stats.activeSOS > 0 && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-destructive">{stats.activeSOS} Active SOS Alert{stats.activeSOS > 1 ? "s" : ""}</p>
              <p className="text-sm text-destructive/70">Students require immediate attention</p>
            </div>
            <Button variant="outline" size="sm" className="border-destructive/30 text-destructive hover:bg-destructive/10" asChild>
              <Link href="/admin/analytics">View</Link>
            </Button>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {statCards.map((s) => (
            <Link href={s.href} key={s.label}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">{s.label}</p>
                      <p className="text-2xl font-bold mt-1">{s.value}</p>
                    </div>
                    <div className={`p-2.5 rounded-xl ${s.color}`}>
                      <s.icon className={`h-5 w-5 ${s.iconColor}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
              <CardDescription>Jump to key management areas</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map((a) => (
                  <Link href={a.href} key={a.href}>
                    <div className="flex flex-col gap-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer h-full">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-primary/10">
                          <a.icon className="h-4 w-4 text-primary" />
                        </div>
                        <p className="text-sm font-medium">{a.label}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">{a.desc}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent Audit */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-lg">Recent Activity</CardTitle>
                <CardDescription>Latest system actions</CardDescription>
              </div>
              <Link href="/admin/audit">
                <Button variant="ghost" size="sm" className="text-primary">
                  View All <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {recentAudit.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">No activity recorded yet</div>
              ) : (
                <div className="space-y-3">
                  {recentAudit.map((log) => (
                    <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg border">
                      <div className="p-1.5 rounded-lg bg-muted mt-0.5">
                        <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{log.action}</p>
                        <p className="text-xs text-muted-foreground">
                          {log.actorName ?? "System"} · {log.tableName}
                        </p>
                        <p className="text-xs text-muted-foreground/60 mt-0.5">
                          {log.createdAt.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Users */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-lg">Recent Registrations</CardTitle>
              <CardDescription>Newest user accounts</CardDescription>
            </div>
            <Link href="/admin/users">
              <Button variant="ghost" size="sm" className="text-primary">
                View All <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentProfiles.map((p) => (
                <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg border">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                    {p.fullName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.fullName}</p>
                    <p className="text-xs text-muted-foreground">{p.email}</p>
                  </div>
                  <Badge variant="outline" className={
                    p.role === "warden" ? "bg-primary/10 text-primary border-primary/20" :
                    p.role === "admin" ? "bg-destructive/10 text-destructive border-destructive/20" :
                    "bg-muted text-muted-foreground"
                  }>
                    {p.role}
                  </Badge>
                  {!p.isActive && (
                    <Badge variant="destructive" className="text-xs">Inactive</Badge>
                  )}
                </div>
              ))}
              {recentProfiles.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No users found</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { ClipboardList } from "lucide-react";
