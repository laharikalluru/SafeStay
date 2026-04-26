"use client";

import { useEffect, useState } from "react";
import { DashboardHeader } from "@/components/dashboard-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Bell,
  AlertTriangle,
  Calendar,
  Wrench,
  Pin,
  Clock,
  User,
} from "lucide-react";
import { fetchAnnouncements, fetchRecentWardenBroadcasts } from "@/lib/supabase-data";
import type { Announcement, AnnouncementType } from "@/lib/types";

const typeConfig: Record<AnnouncementType, { icon: React.ElementType; color: string; bgColor: string; label: string }> = {
  general: { icon: Bell, color: "text-muted-foreground", bgColor: "bg-muted", label: "General" },
  emergency: { icon: AlertTriangle, color: "text-destructive", bgColor: "bg-destructive/10", label: "Emergency" },
  maintenance: { icon: Wrench, color: "text-warning-foreground", bgColor: "bg-warning/10", label: "Maintenance" },
  event: { icon: Calendar, color: "text-primary", bgColor: "bg-primary/10", label: "Event" },
};

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [rows, broadcasts] = await Promise.all([
        fetchAnnouncements(),
        fetchRecentWardenBroadcasts(25),
      ]);

      const broadcastAsAnnouncements: Announcement[] = broadcasts.map((b) => ({
        id: `broadcast:${b.id}`,
        title: b.type === "general" ? "Emergency broadcast" : `${b.type.toUpperCase()} alert`,
        content: b.message ?? "",
        type: b.type === "general" ? "general" : "emergency",
        createdBy: b.createdByName,
        createdAt: b.createdAt,
        isPinned: false,
      }));

      const merged = [...rows, ...broadcastAsAnnouncements].sort(
        (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)
      );

      setAnnouncements(merged);
      setLoading(false);
    };
    void load();
  }, []);

  const pinnedAnnouncements = announcements.filter((a) => a.isPinned);
  const regularAnnouncements = announcements.filter((a) => !a.isPinned);

  return (
    <div className="min-h-screen">
      <DashboardHeader 
        title="Announcements"
        subtitle="Important updates from hostel administration"
      />

      <div className="p-4 lg:p-6 space-y-6">
        {/* Emergency Alerts Banner */}
        {announcements.some((a) => a.type === "emergency") && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-destructive">Emergency Alert</h3>
                <p className="text-sm text-destructive/80 mt-1">
                  {announcements.find((a) => a.type === "emergency")?.content}
                </p>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading announcements…</p>
        ) : null}

        <Tabs defaultValue="all" className="w-full">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="event">Events</TabsTrigger>
            <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-6 space-y-6">
            {/* Pinned Announcements */}
            {pinnedAnnouncements.length > 0 && (
              <div>
                <h2 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                  <Pin className="h-4 w-4" />
                  Pinned Announcements
                </h2>
                <div className="space-y-4">
                  {pinnedAnnouncements.map((announcement) => (
                    <AnnouncementCard key={announcement.id} announcement={announcement} />
                  ))}
                </div>
              </div>
            )}

            {/* Regular Announcements */}
            {regularAnnouncements.length > 0 && (
              <div>
                <h2 className="text-sm font-medium text-muted-foreground mb-3">
                  Recent Announcements
                </h2>
                <div className="space-y-4">
                  {regularAnnouncements.map((announcement) => (
                    <AnnouncementCard key={announcement.id} announcement={announcement} />
                  ))}
                </div>
              </div>
            )}

            {!loading && announcements.length === 0 && (
              <div className="text-center py-12">
                <Bell className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="font-medium">No announcements</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Check back later for updates
                </p>
              </div>
            )}
          </TabsContent>

          {["general", "event", "maintenance"].map((type) => (
            <TabsContent key={type} value={type} className="mt-6">
              <div className="space-y-4">
                {announcements
                  .filter((a) => a.type === type)
                  .map((announcement) => (
                    <AnnouncementCard key={announcement.id} announcement={announcement} />
                  ))}
                {announcements.filter((a) => a.type === type).length === 0 && (
                  <div className="text-center py-12">
                    <Bell className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                    <h3 className="font-medium">No {type} announcements</h3>
                  </div>
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
}

function AnnouncementCard({ announcement }: { announcement: Announcement }) {
  const config = typeConfig[announcement.type];
  const Icon = config.icon;

  return (
    <Card className={announcement.type === "emergency" ? "border-destructive/30" : ""}>
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <div className={`p-2.5 rounded-lg ${config.bgColor}`}>
            <Icon className={`h-5 w-5 ${config.color}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold">{announcement.title}</h3>
                  {announcement.isPinned && (
                    <Badge variant="secondary" className="text-xs">
                      <Pin className="h-3 w-3 mr-1" />
                      Pinned
                    </Badge>
                  )}
                  <Badge variant="outline" className={`${config.bgColor} ${config.color} border-0`}>
                    {config.label}
                  </Badge>
                </div>
                <p className="text-muted-foreground mt-2 leading-relaxed">
                  {announcement.content}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {new Date(announcement.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <span className="flex items-center gap-1">
                <User className="h-3.5 w-3.5" />
                {announcement.createdBy}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
