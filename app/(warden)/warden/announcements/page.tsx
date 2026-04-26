"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { WardenHeader } from "@/components/warden-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Bell,
  Plus,
  AlertTriangle,
  Info,
  Calendar,
  Clock,
  Edit,
  Trash2,
  Eye,
} from "lucide-react";
import { fetchAnnouncements } from "@/lib/supabase-data";
import type { Announcement } from "@/lib/types";

const priorityConfig = {
  normal: {
    icon: Info,
    color: "bg-primary/10 text-primary border-primary/20",
    iconColor: "text-primary",
  },
  important: {
    icon: AlertTriangle,
    color: "bg-warning/10 text-warning-foreground border-warning/20",
    iconColor: "text-warning-foreground",
  },
  urgent: {
    icon: AlertTriangle,
    color: "bg-destructive/10 text-destructive border-destructive/20",
    iconColor: "text-destructive",
  },
};

export default function WardenAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const rows = await fetchAnnouncements();
      setAnnouncements(rows);
      setLoading(false);
    };
    void load();
  }, []);

  return (
    <div className="min-h-screen">
      <WardenHeader title="Announcements" subtitle="Manage hostel announcements" />

      <div className="p-4 lg:p-6 space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading announcements…</p>
        ) : null}

        {/* Header Actions */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">
              {announcements.length} total announcements
            </p>
          </div>
          <Link href="/warden/announcements/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Announcement
            </Button>
          </Link>
        </div>

        {/* Announcements List */}
        <div className="space-y-4">
          {announcements.map((announcement) => {
            const priority = announcement.priority ?? "normal";
            const config = priorityConfig[priority as keyof typeof priorityConfig] ?? priorityConfig.normal;
            const Icon = config.icon;
            return (
              <Card key={announcement.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl ${priority === "urgent" ? "bg-destructive/10" : priority === "important" ? "bg-warning/10" : "bg-primary/10"}`}>
                      <Icon className={`h-5 w-5 ${config.iconColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold">{announcement.title}</h3>
                            <Badge variant="outline" className={config.color}>
                              {priority}
                            </Badge>
                            {announcement.expiresAt && new Date(announcement.expiresAt) < new Date() && (
                              <Badge variant="outline" className="bg-muted">
                                Expired
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                            {announcement.content}
                          </p>
                          <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(announcement.createdAt).toLocaleDateString()}
                            </span>
                            {announcement.expiresAt && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                Expires: {new Date(announcement.expiresAt).toLocaleDateString()}
                              </span>
                            )}
                            {announcement.isPinned && (
                              <span className="flex items-center gap-1">
                                <Bell className="h-3 w-3" />
                                Pinned
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2 flex-shrink-0">
                          <Button variant="outline" size="icon">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
