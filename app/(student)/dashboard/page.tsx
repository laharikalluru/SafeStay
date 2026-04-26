"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  MessageSquareWarning,
  Bell,
  FileText,
  Heart,
  MessageCircle,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Droplets,
  UtensilsCrossed,
  Sparkles,
  Zap,
  Shield,
  Calendar,
  AlertTriangle,
  Flame,
  Siren,
  BedDouble,
  Building2,
} from "lucide-react";
import { currentUser } from "@/lib/mock-data";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import {
  acknowledgeEmergencyBroadcast,
  fetchAnnouncements,
  fetchMyBroadcastAcknowledgementAlertIds,
  fetchMyComplaints,
  fetchMyOutpasses,
  fetchRecentWardenBroadcasts,
  fetchMyRoomAssignment,
  fetchMyRoommates,
} from "@/lib/supabase-data";
import type { Announcement, Complaint, EmergencyAlert, Outpass, RoomAssignment } from "@/lib/types";

const quickActions = [
  { href: "/complaints/new", label: "Report Issue", icon: MessageSquareWarning, color: "bg-chart-1" },
  { href: "/outpass/new", label: "Apply Outpass", icon: FileText, color: "bg-chart-2" },
  { href: "/health/new", label: "Health Report", icon: Heart, color: "bg-chart-4" },
  { href: "/feedback/new", label: "Give Feedback", icon: MessageCircle, color: "bg-chart-3" },
];

const statusColors = {
  pending: "bg-warning/10 text-warning-foreground border-warning/20",
  "in-progress": "bg-primary/10 text-primary border-primary/20",
  resolved: "bg-success/10 text-success border-success/20",
  approved: "bg-success/10 text-success border-success/20",
  rejected: "bg-destructive/10 text-destructive border-destructive/20",
};

const categoryIcons: Record<string, React.ElementType> = {
  water: Droplets,
  food: UtensilsCrossed,
  cleaning: Sparkles,
  electricity: Zap,
  security: Shield,
};

function broadcastIcon(type: EmergencyAlert["type"]) {
  switch (type) {
    case "fire":
      return Flame;
    case "security":
      return Shield;
    case "medical":
      return Siren;
    default:
      return AlertTriangle;
  }
}

export default function DashboardPage() {
  const [studentFirstName, setStudentFirstName] = useState(currentUser.name.split(" ")[0]);
  const [myComplaints, setMyComplaints] = useState<Complaint[]>([]);
  const [myOutpasses, setMyOutpasses] = useState<Outpass[]>([]);
  const [recentAnnouncements, setRecentAnnouncements] = useState<Announcement[]>([]);
  const [wardenBroadcasts, setWardenBroadcasts] = useState<EmergencyAlert[]>([]);
  const [broadcastAckIds, setBroadcastAckIds] = useState<Set<string>>(new Set());
  const [broadcastAckError, setBroadcastAckError] = useState("");
  const [ackWorkingId, setAckWorkingId] = useState<string | null>(null);
  const [roomAssignment, setRoomAssignment] = useState<RoomAssignment | null>(null);
  const [roommates, setRoommates] = useState<RoomAssignment[]>([]);

  useEffect(() => {
    const loadSessionUser = async () => {
      const session = await getCurrentSessionUser();
      if (session?.role === "student") {
        setStudentFirstName(session.fullName.split(" ")[0] ?? currentUser.name.split(" ")[0]);
      }
    };
    void loadSessionUser();
  }, []);

  useEffect(() => {
    const load = async () => {
      const [complaints, announcements, outpasses, broadcasts, ackIds, room, roomMates] = await Promise.all([
        fetchMyComplaints(),
        fetchAnnouncements(),
        fetchMyOutpasses(),
        fetchRecentWardenBroadcasts(8),
        fetchMyBroadcastAcknowledgementAlertIds(),
        fetchMyRoomAssignment(),
        fetchMyRoommates(),
      ]);
      setMyComplaints(complaints);
      setMyOutpasses(outpasses);
      setRecentAnnouncements(announcements.slice(0, 3));
      setWardenBroadcasts(broadcasts);
      setBroadcastAckIds(ackIds);
      setRoomAssignment(room);
      setRoommates(roomMates);
    };
    void load();
  }, []);

  const pendingComplaints = myComplaints.filter(c => c.status === "pending" || c.status === "in-progress");

  const handleAcknowledgeBroadcast = async (alertId: string) => {
    setBroadcastAckError("");
    setAckWorkingId(alertId);
    const result = await acknowledgeEmergencyBroadcast(alertId);
    setAckWorkingId(null);
    if (!result.ok) {
      setBroadcastAckError(result.message);
      return;
    }
    setBroadcastAckIds((prev) => new Set(prev).add(alertId));
  };

  return (
    <div className="min-h-screen">
      <DashboardHeader 
        title={`Welcome, ${studentFirstName}!`}
        subtitle="Here's what's happening in your hostel"
      />

      <div className="p-4 lg:p-6 space-y-6">
        {/* Quick Actions */}
        <section>
          <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {quickActions.map((action) => (
              <Link key={action.href} href={action.href}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer group h-full">
                  <CardContent className="p-4 flex flex-col items-center text-center gap-3">
                    <div className={`p-3 rounded-xl ${action.color} text-primary-foreground group-hover:scale-110 transition-transform`}>
                      <action.icon className="h-6 w-6" />
                    </div>
                    <span className="font-medium text-sm">{action.label}</span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        <section>
          {roomAssignment ? (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-primary/10 shrink-0">
                    <BedDouble className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-muted-foreground">My Room</p>
                    <div className="flex items-center gap-3 flex-wrap mt-0.5">
                      <p className="font-bold text-lg">Room {roomAssignment.roomNumber ?? "—"}</p>
                      {roomAssignment.blockName && (
                        <span className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Building2 className="h-3.5 w-3.5" />
                          {roomAssignment.blockName}
                        </span>
                      )}
                      {roomAssignment.floor !== undefined && (
                        <span className="text-sm text-muted-foreground">Floor {roomAssignment.floor}</span>
                      )}
                      {roomAssignment.bedNumber && (
                        <span className="text-sm text-muted-foreground">Bed {roomAssignment.bedNumber}</span>
                      )}
                    </div>
                    <div className="mt-2 text-sm">
                      <span className="text-muted-foreground">Roommates: </span>
                      <span className="font-medium">
                        {roommates.length > 0
                          ? roommates.map((r) => r.studentName ?? "Unknown").join(", ")
                          : "No roommates assigned"}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Alert className="border-yellow-400/40 bg-yellow-500/10 text-yellow-800 dark:text-yellow-300">
              <AlertDescription>Room not yet assigned. Contact your warden.</AlertDescription>
            </Alert>
          )}
        </section>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* My Complaints */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-lg">My Complaints</CardTitle>
                  <CardDescription>Track your reported issues</CardDescription>
                </div>
                <Link href="/complaints">
                  <Button variant="ghost" size="sm" className="text-primary">
                    View All <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {myComplaints.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageSquareWarning className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No complaints yet</p>
                    <Link href="/complaints/new">
                      <Button variant="link" className="mt-2">Report an issue</Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myComplaints.slice(0, 4).map((complaint) => {
                      const Icon = categoryIcons[complaint.category] || MessageSquareWarning;
                      return (
                        <div
                          key={complaint.id}
                          className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                        >
                          <div className="p-2 rounded-lg bg-muted">
                            <Icon className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-medium text-sm truncate">{complaint.title}</h4>
                              <Badge variant="outline" className={statusColors[complaint.status]}>
                                {complaint.status === "in-progress" ? "In Progress" : complaint.status.charAt(0).toUpperCase() + complaint.status.slice(1)}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(complaint.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Stats Cards */}
          <div className="space-y-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Active Complaints</p>
                    <p className="text-2xl font-bold text-primary">{pendingComplaints.length}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-primary/10">
                    <AlertCircle className="h-6 w-6 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Resolved Issues</p>
                    <p className="text-2xl font-bold text-success">{myComplaints.filter(c => c.status === "resolved").length}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-success/10">
                    <CheckCircle2 className="h-6 w-6 text-success" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Pending Outpass</p>
                    <p className="text-2xl font-bold">{myOutpasses.filter(o => o.status === "pending").length}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-muted">
                    <FileText className="h-6 w-6 text-muted-foreground" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Warden emergency broadcasts — acknowledge */}
        {wardenBroadcasts.length > 0 ? (
          <Card className="border-destructive/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                Emergency broadcasts
              </CardTitle>
              <CardDescription>
                Warden alerts for all students. Tap acknowledge after you have read the message.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {broadcastAckError ? (
                <p className="text-sm text-destructive">{broadcastAckError}</p>
              ) : null}
              {wardenBroadcasts.map((b) => {
                const Icon = broadcastIcon(b.type);
                const acked = broadcastAckIds.has(b.id);
                return (
                  <div
                    key={b.id}
                    className="flex flex-col sm:flex-row sm:items-start gap-3 p-4 rounded-lg border bg-card"
                  >
                    <div className="p-2 rounded-lg bg-destructive/10 shrink-0">
                      <Icon className="h-5 w-5 text-destructive" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="destructive">Official</Badge>
                        <Badge variant="outline">{b.type}</Badge>
                      </div>
                      <p className="text-sm">{b.message}</p>
                      <p className="text-xs text-muted-foreground">
                        {b.createdAt.toLocaleString()} · {b.createdByName}
                      </p>
                    </div>
                    <div className="shrink-0">
                      {acked ? (
                        <Badge variant="outline" className="bg-success/10 text-success border-success/20">
                          <CheckCircle2 className="h-3 w-3 mr-1 inline" />
                          Acknowledged
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={ackWorkingId === b.id}
                          onClick={() => void handleAcknowledgeBroadcast(b.id)}
                        >
                          {ackWorkingId === b.id ? "Saving…" : "I’ve read this"}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ) : null}

        {/* Announcements */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-lg">Recent Announcements</CardTitle>
              <CardDescription>Important updates from hostel administration</CardDescription>
            </div>
            <Link href="/announcements">
              <Button variant="ghost" size="sm" className="text-primary">
                View All <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentAnnouncements.map((announcement) => (
                <div
                  key={announcement.id}
                  className="flex items-start gap-4 p-4 rounded-lg border bg-card"
                >
                  <div className={`p-2 rounded-lg ${
                    announcement.type === "emergency" ? "bg-destructive/10" :
                    announcement.type === "event" ? "bg-primary/10" :
                    announcement.type === "maintenance" ? "bg-warning/10" : "bg-muted"
                  }`}>
                    {announcement.type === "emergency" ? (
                      <AlertCircle className={`h-5 w-5 ${announcement.type === "emergency" ? "text-destructive" : "text-muted-foreground"}`} />
                    ) : announcement.type === "event" ? (
                      <Calendar className="h-5 w-5 text-primary" />
                    ) : (
                      <Bell className={`h-5 w-5 ${announcement.type === "maintenance" ? "text-warning-foreground" : "text-muted-foreground"}`} />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-medium">{announcement.title}</h4>
                      {announcement.isPinned && (
                        <Badge variant="secondary" className="text-xs">Pinned</Badge>
                      )}
                      {announcement.type === "emergency" && (
                        <Badge variant="destructive" className="text-xs">Urgent</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {announcement.content}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {new Date(announcement.createdAt).toLocaleDateString()} by {announcement.createdBy}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
