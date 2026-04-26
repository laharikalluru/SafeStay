"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { WardenHeader } from "@/components/warden-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MessageSquareWarning,
  Bell,
  FileText,
  Users,
  AlertTriangle,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Droplets,
  UtensilsCrossed,
  Zap,
  Shield,
  BedDouble,
  Search,
  AlertOctagon,
} from "lucide-react";
import { wardenUser } from "@/lib/mock-data";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import {
  fetchAllComplaints,
  fetchAllOutpasses,
  fetchCheckedInVisitorCount,
  fetchAllRooms,
  fetchSLAConfig,
  fetchStudentProfileCount,
} from "@/lib/supabase-data";
import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import { getSLAStatus, DEFAULT_SLA_HOURS } from "@/lib/sla";
import type { Complaint, Outpass } from "@/lib/types";
import type { ComplaintCategory } from "@/lib/types";

const statusColors = {
  pending: "bg-warning/10 text-warning-foreground border-warning/20",
  "in-progress": "bg-primary/10 text-primary border-primary/20",
  resolved: "bg-success/10 text-success border-success/20",
  approved: "bg-success/10 text-success border-success/20",
  rejected: "bg-destructive/10 text-destructive border-destructive/20",
};

const priorityColors = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-primary/10 text-primary",
  high: "bg-warning/10 text-warning-foreground",
  urgent: "bg-destructive/10 text-destructive",
};

const categoryIcons: Record<string, React.ElementType> = {
  water: Droplets,
  food: UtensilsCrossed,
  electricity: Zap,
  security: Shield,
};

export default function WardenDashboardPage() {
  const [wardenTitleName, setWardenTitleName] = useState(wardenUser.name.split(" ")[1]);
  const [allComplaints, setAllComplaints] = useState<Complaint[]>([]);
  const [allOutpasses, setAllOutpasses] = useState<Outpass[]>([]);
  const [activeVisitorCount, setActiveVisitorCount] = useState(0);
  const [studentCount, setStudentCount] = useState(0);
  const [roomsFullCount, setRoomsFullCount] = useState(0);
  const [overdueComplaintsCount, setOverdueComplaintsCount] = useState(0);
  const [verifyQuery, setVerifyQuery] = useState("");
  const [verifyResult, setVerifyResult] = useState<Outpass | null | "not-found">(null);

  useEffect(() => {
    const loadSessionUser = async () => {
      const session = await getCurrentSessionUser();
      if (session?.role === "warden") {
        const defaultName = wardenUser.name.split(" ")[1];
        setWardenTitleName(session.fullName.split(" ")[0] ?? defaultName);
      }
    };
    void loadSessionUser();
  }, []);

  useEffect(() => {
    const load = async () => {
      const [complaints, outpasses, visitorCount, students, rooms, slaConfig] = await Promise.all([
        fetchAllComplaints(),
        fetchAllOutpasses(),
        fetchCheckedInVisitorCount(),
        fetchStudentProfileCount(),
        fetchAllRooms(),
        fetchSLAConfig(),
      ]);
      setAllComplaints(complaints);
      setAllOutpasses(outpasses);
      setActiveVisitorCount(visitorCount);
      setStudentCount(students);
      setRoomsFullCount(rooms.filter((room) => room.capacity > 0 && room.currentOccupancy >= room.capacity).length);
      const getHours = (category: string) =>
        slaConfig.find((cfg) => cfg.category === category)?.hours
        ?? DEFAULT_SLA_HOURS[category as ComplaintCategory]
        ?? 48;
      setOverdueComplaintsCount(
        complaints.filter(
          (complaint) =>
            complaint.status !== "resolved"
            && complaint.status !== "rejected"
            && getSLAStatus(complaint.category as ComplaintCategory, complaint.createdAt, getHours(complaint.category)) === "overdue"
        ).length
      );
    };
    void load();
  }, []);

  // Auto-refresh student count when profiles change
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const channel = supabase
      .channel("warden-dashboard-profiles")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => {
          void (async () => {
            const students = await fetchStudentProfileCount();
            setStudentCount(students);
          })();
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  const pendingComplaints = allComplaints.filter(c => c.status === "pending" || c.status === "in-progress");
  const pendingOutpasses = allOutpasses.filter(o => o.status === "pending");
  const urgentComplaints = allComplaints.filter(c => c.priority === "urgent" && c.status !== "resolved");

  const verifyOutpass = () => {
    const q = verifyQuery.trim().toLowerCase();
    if (!q) return;
    const found = allOutpasses.find((o) => o.id.toLowerCase().startsWith(q));
    setVerifyResult(found ?? "not-found");
  };

  return (
    <div className="min-h-screen">
      <WardenHeader 
        title={`Welcome, ${wardenTitleName}!`}
        subtitle="Hostel Administration Dashboard"
      />

      <div className="p-4 lg:p-6 space-y-6">
        {/* Urgent Alerts Banner */}
        {urgentComplaints.length > 0 && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-semibold text-destructive">Urgent Attention Required</h3>
                <p className="text-sm text-destructive/80 mt-1">
                  You have {urgentComplaints.length} urgent complaint{urgentComplaints.length > 1 ? 's' : ''} that need immediate attention.
                </p>
              </div>
              <Link href="/warden/complaints?priority=urgent">
                <Button variant="outline" size="sm" className="border-destructive/30 text-destructive hover:bg-destructive/10">
                  View Now
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Students</p>
                  <p className="text-2xl font-bold">{studentCount}</p>
                </div>
                <div className="p-3 rounded-xl bg-primary/10">
                  <Users className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending Complaints</p>
                  <p className="text-2xl font-bold text-warning-foreground">{pendingComplaints.length}</p>
                </div>
                <div className="p-3 rounded-xl bg-warning/10">
                  <MessageSquareWarning className="h-6 w-6 text-warning-foreground" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending Outpasses</p>
                  <p className="text-2xl font-bold">{pendingOutpasses.length}</p>
                </div>
                <div className="p-3 rounded-xl bg-muted">
                  <FileText className="h-6 w-6 text-muted-foreground" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Visitors</p>
                  <p className="text-2xl font-bold text-primary">{activeVisitorCount}</p>
                </div>
                <div className="p-3 rounded-xl bg-primary/10">
                  <Users className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Overdue Complaints</p>
                  <p className="text-2xl font-bold text-destructive">{overdueComplaintsCount}</p>
                </div>
                <div className="p-3 rounded-xl bg-destructive/10">
                  <AlertOctagon className="h-6 w-6 text-destructive" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Rooms Full</p>
                  <p className="text-2xl font-bold text-warning-foreground">{roomsFullCount}</p>
                </div>
                <div className="p-3 rounded-xl bg-warning/10">
                  <BedDouble className="h-6 w-6 text-warning-foreground" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Complaints */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-lg">Recent Complaints</CardTitle>
                <CardDescription>Issues requiring attention</CardDescription>
              </div>
              <Link href="/warden/complaints">
                <Button variant="ghost" size="sm" className="text-primary">
                  View All <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pendingComplaints.slice(0, 5).map((complaint) => {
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
                          <Badge variant="outline" className={priorityColors[complaint.priority]}>
                            {complaint.priority}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {complaint.isAnonymous ? "Anonymous" : complaint.userName} 
                          {complaint.roomNumber && ` - Room ${complaint.roomNumber}`}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <Clock className="h-3 w-3" />
                          {new Date(complaint.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant="outline" className={statusColors[complaint.status]}>
                        {complaint.status === "in-progress" ? "In Progress" : "Pending"}
                      </Badge>
                    </div>
                  );
                })}
                {pendingComplaints.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No pending complaints</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Pending Outpasses */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-lg">Pending Outpasses</CardTitle>
                <CardDescription>Leave requests awaiting approval</CardDescription>
              </div>
              <Link href="/warden/outpass">
                <Button variant="ghost" size="sm" className="text-primary">
                  View All <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pendingOutpasses.map((outpass) => (
                  <div
                    key={outpass.id}
                    className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                  >
                    <div className="p-2 rounded-lg bg-warning/10">
                      <Clock className="h-4 w-4 text-warning-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-sm">{outpass.userName}</h4>
                        <span className="text-xs text-muted-foreground">Room {outpass.roomNumber}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{outpass.destination}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(outpass.departureDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })} - {new Date(outpass.returnDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="h-8 text-destructive" asChild>
                        <Link href="/warden/outpass">Review</Link>
                      </Button>
                    </div>
                  </div>
                ))}
                {pendingOutpasses.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No pending outpass requests</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Verify Outpass</CardTitle>
            <CardDescription>Enter an outpass ID to validate and view student details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Enter outpass ID..."
                value={verifyQuery}
                onChange={(e) => setVerifyQuery(e.target.value)}
              />
              <Button variant="outline" onClick={verifyOutpass}>
                <Search className="h-4 w-4 mr-1" />
                Verify
              </Button>
            </div>
            {verifyResult === "not-found" ? (
              <p className="text-sm text-destructive">No outpass found for that ID in your block.</p>
            ) : null}
            {verifyResult && verifyResult !== "not-found" ? (
              <div className="rounded-lg border p-3 text-sm grid grid-cols-2 gap-3">
                <p><span className="text-muted-foreground">Student:</span> {verifyResult.userName}</p>
                <p><span className="text-muted-foreground">Room:</span> {verifyResult.roomNumber}</p>
                <p><span className="text-muted-foreground">Destination:</span> {verifyResult.destination}</p>
                <p><span className="text-muted-foreground">Status:</span> {verifyResult.status}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <Link href="/warden/announcements/new">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                  <Bell className="h-6 w-6" />
                  <span>Post Announcement</span>
                </Button>
              </Link>
              <Link href="/warden/complaints">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                  <MessageSquareWarning className="h-6 w-6" />
                  <span>Manage Complaints</span>
                </Button>
              </Link>
              <Link href="/warden/visitors">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                  <Users className="h-6 w-6" />
                  <span>Log Visitor</span>
                </Button>
              </Link>
              <Link href="/warden/alerts">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2 text-destructive border-destructive/30 hover:bg-destructive/10">
                  <AlertTriangle className="h-6 w-6" />
                  <span>Send Alert</span>
                </Button>
              </Link>
              <Link href="/warden/rooms">
                <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                  <BedDouble className="h-6 w-6" />
                  <span>Rooms</span>
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
