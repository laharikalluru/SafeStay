"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { WardenHeader } from "@/components/warden-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Search,
  Filter,
  Clock,
  CheckCircle2,
  AlertCircle,
  Droplets,
  UtensilsCrossed,
  Zap,
  Shield,
  MessageSquareWarning,
  Eye,
  MessageSquare,
} from "lucide-react";
import { fetchAllComplaints, updateComplaintWarden, insertNotification, insertAuditLog, fetchSLAConfig } from "@/lib/supabase-data";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import { getSLAStatus, DEFAULT_SLA_HOURS } from "@/lib/sla";
import type { Complaint, SLAConfig } from "@/lib/types";
import type { ComplaintCategory } from "@/lib/types";

const statusColors = {
  pending: "bg-warning/10 text-warning-foreground border-warning/20",
  "in-progress": "bg-primary/10 text-primary border-primary/20",
  resolved: "bg-success/10 text-success border-success/20",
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

export default function WardenComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [slaConfig, setSlaConfig] = useState<SLAConfig[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [rows, cfg] = await Promise.all([fetchAllComplaints(), fetchSLAConfig()]);
      setComplaints(rows);
      setSlaConfig(cfg);
      setLoading(false);
    };
    void load();
  }, []);

  const getSLAHours = (category: string): number => {
    const found = slaConfig.find((c) => c.category === category);
    return found?.hours ?? DEFAULT_SLA_HOURS[category as ComplaintCategory] ?? 48;
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [responseText, setResponseText] = useState("");
  const [newStatus, setNewStatus] = useState("");

  const filteredComplaints = complaints.filter((complaint) => {
    const matchesSearch =
      complaint.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      complaint.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || complaint.status === statusFilter;
    const matchesPriority = priorityFilter === "all" || complaint.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const handleUpdateComplaint = async () => {
    if (!selectedComplaint) return;
    const session = await getCurrentSessionUser();
    const wardenName = session?.fullName ?? "Warden";

    const result = await updateComplaintWarden(selectedComplaint.id, {
      status: newStatus as Complaint["status"],
      response: responseText || undefined,
    });

    if (!result.ok) return;

    // Notify complaint owner (skip anonymous)
    if (!selectedComplaint.isAnonymous && selectedComplaint.userId) {
      void insertNotification({
        userId: selectedComplaint.userId,
        title: `Complaint ${newStatus === "resolved" ? "Resolved ✓" : "Updated"}`,
        message: responseText ? `Warden response: ${responseText.slice(0, 80)}` : `Your complaint status changed to ${newStatus}.`,
        type: "complaint_update",
        link: "/complaints",
      });
    }
    void insertAuditLog({
      actorName: wardenName,
      action: `Complaint status → ${newStatus}`,
      tableName: "complaints",
      recordId: selectedComplaint.id,
      oldValues: { status: selectedComplaint.status },
      newValues: { status: newStatus },
    });

    const rows = await fetchAllComplaints();
    setComplaints(rows);
    setSelectedComplaint(null);
    setResponseText("");
    setNewStatus("");
  };

  const openComplaintDialog = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setNewStatus(complaint.status);
    setResponseText(complaint.response || "");
  };

  return (
    <div className="min-h-screen">
      <WardenHeader title="Complaint Management" subtitle="Review and respond to student complaints" />

      <div className="p-4 lg:p-6 space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading complaints…</p>
        ) : null}

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search complaints..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-3">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[140px]">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priority</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-warning-foreground">
                {complaints.filter((c) => c.status === "pending").length}
              </p>
              <p className="text-sm text-muted-foreground">Pending</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-primary">
                {complaints.filter((c) => c.status === "in-progress").length}
              </p>
              <p className="text-sm text-muted-foreground">In Progress</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-success">
                {complaints.filter((c) => c.status === "resolved").length}
              </p>
              <p className="text-sm text-muted-foreground">Resolved</p>
            </CardContent>
          </Card>
        </div>

        {/* Complaints List */}
        <div className="space-y-3">
          {filteredComplaints.map((complaint) => {
            const Icon = categoryIcons[complaint.category] || MessageSquareWarning;
            return (
              <Card key={complaint.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-xl bg-muted">
                      <Icon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold">{complaint.title}</h3>
                            <Badge variant="outline" className={priorityColors[complaint.priority]}>
                              {complaint.priority}
                            </Badge>
                            <Badge variant="outline" className={statusColors[complaint.status]}>
                              {complaint.status === "in-progress" ? "In Progress" : complaint.status}
                            </Badge>
                            {complaint.status !== "resolved" && complaint.status !== "rejected" && (() => {
                              const slaStatus = getSLAStatus(complaint.category as ComplaintCategory, complaint.createdAt, getSLAHours(complaint.category));
                              return (
                                <span className="inline-flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">SLA Status</span>
                                  <Badge variant="outline" className={
                                    slaStatus === "overdue" ? "bg-destructive/10 text-destructive border-destructive/20" :
                                    slaStatus === "due-soon" ? "bg-yellow-500/10 text-yellow-700 border-yellow-300 dark:text-yellow-400" :
                                    "bg-green-500/10 text-green-600 border-green-200"
                                  }>
                                    {slaStatus === "overdue" ? "Overdue" : slaStatus === "due-soon" ? "Due Soon" : "On Track"}
                                  </Badge>
                                </span>
                              );
                            })()}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                            {complaint.description}
                          </p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            <span>
                              {complaint.isAnonymous ? "Anonymous" : complaint.userName}
                              {complaint.roomNumber && ` - Room ${complaint.roomNumber}`}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(complaint.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openComplaintDialog(complaint)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => openComplaintDialog(complaint)}
                          >
                            <MessageSquare className="h-4 w-4 mr-1" />
                            Respond
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {filteredComplaints.length === 0 && (
            <Card>
              <CardContent className="p-12 text-center">
                <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No complaints found matching your filters.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Response Dialog */}
      <Dialog open={!!selectedComplaint} onOpenChange={() => setSelectedComplaint(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedComplaint?.title}</DialogTitle>
            <DialogDescription>
              {selectedComplaint?.isAnonymous ? "Anonymous" : selectedComplaint?.userName}
              {selectedComplaint?.roomNumber && ` - Room ${selectedComplaint.roomNumber}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-2">Description</h4>
              <p className="text-sm text-muted-foreground bg-muted p-3 rounded-lg">
                {selectedComplaint?.description}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-medium mb-2">Category</h4>
                <Badge variant="outline" className="capitalize">
                  {selectedComplaint?.category}
                </Badge>
              </div>
              <div>
                <h4 className="text-sm font-medium mb-2">Update Status</h4>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-medium mb-2">Response to Student</h4>
              <Textarea
                placeholder="Enter your response..."
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedComplaint(null)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateComplaint}>Update Complaint</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
