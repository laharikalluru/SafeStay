"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Search,
  Filter,
  Clock,
  MessageSquareWarning,
  Droplets,
  UtensilsCrossed,
  Sparkles,
  Shirt,
  Zap,
  Wrench,
  Shield,
  MoreHorizontal,
  Eye,
  ChevronRight,
} from "lucide-react";
import { complaintCategories } from "@/lib/mock-data";
import type { Complaint, ComplaintStatus, ComplaintCategory } from "@/lib/types";
import { fetchMyComplaints } from "@/lib/supabase-data";

const statusColors: Record<ComplaintStatus, string> = {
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
  cleaning: Sparkles,
  laundry: Shirt,
  electricity: Zap,
  maintenance: Wrench,
  security: Shield,
  other: MoreHorizontal,
};

export default function ComplaintsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [myComplaints, setMyComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const rows = await fetchMyComplaints();
      setMyComplaints(rows);
      setLoading(false);
    };
    void load();
  }, []);
  
  const filteredComplaints = myComplaints.filter(complaint => {
    const matchesSearch = complaint.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         complaint.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "all" || complaint.category === categoryFilter;
    const matchesStatus = statusFilter === "all" || complaint.status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const stats = {
    total: myComplaints.length,
    pending: myComplaints.filter(c => c.status === "pending").length,
    inProgress: myComplaints.filter(c => c.status === "in-progress").length,
    resolved: myComplaints.filter(c => c.status === "resolved").length,
  };

  return (
    <div className="min-h-screen">
      <DashboardHeader 
        title="Complaints"
        subtitle="Report and track hostel issues"
      />

      <div className="p-4 lg:p-6 space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading complaints…</p>
        ) : null}
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Pending</p>
              <p className="text-2xl font-bold text-warning-foreground">{stats.pending}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">In Progress</p>
              <p className="text-2xl font-bold text-primary">{stats.inProgress}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Resolved</p>
              <p className="text-2xl font-bold text-success">{stats.resolved}</p>
            </CardContent>
          </Card>
        </div>

        {/* Actions Bar */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex flex-1 gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search complaints..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[140px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {complaintCategories.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[130px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Link href="/complaints/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Complaint
            </Button>
          </Link>
        </div>

        {/* Complaints List */}
        <Card>
          <CardHeader>
            <CardTitle>Your Complaints</CardTitle>
            <CardDescription>
              {filteredComplaints.length} complaint{filteredComplaints.length !== 1 ? 's' : ''} found
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredComplaints.length === 0 ? (
              <div className="text-center py-12">
                <MessageSquareWarning className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="font-medium text-foreground">No complaints found</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {searchQuery || categoryFilter !== "all" || statusFilter !== "all"
                    ? "Try adjusting your filters"
                    : "You haven't reported any issues yet"}
                </p>
                <Link href="/complaints/new">
                  <Button className="mt-4">Report an Issue</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredComplaints.map((complaint) => {
                  const Icon = categoryIcons[complaint.category] || MessageSquareWarning;
                  return (
                    <Link
                      key={complaint.id}
                      href={`/complaints/${complaint.id}`}
                      className="block"
                    >
                      <div className="flex items-start gap-4 p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors group">
                        <div className="p-2.5 rounded-lg bg-muted group-hover:bg-background transition-colors">
                          <Icon className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-medium">{complaint.title}</h4>
                                <Badge variant="outline" className={statusColors[complaint.status]}>
                                  {complaint.status === "in-progress" ? "In Progress" : complaint.status.charAt(0).toUpperCase() + complaint.status.slice(1)}
                                </Badge>
                                <Badge variant="outline" className={priorityColors[complaint.priority]}>
                                  {complaint.priority.charAt(0).toUpperCase() + complaint.priority.slice(1)}
                                </Badge>
                                {complaint.isAnonymous && (
                                  <Badge variant="secondary" className="text-xs">Anonymous</Badge>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                                {complaint.description}
                              </p>
                              <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {new Date(complaint.createdAt).toLocaleDateString()}
                                </span>
                                {complaint.roomNumber && (
                                  <span>Room {complaint.roomNumber}</span>
                                )}
                              </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors flex-shrink-0" />
                          </div>
                          {complaint.response && (
                            <div className="mt-3 p-3 rounded-md bg-muted/50 border-l-2 border-primary">
                              <p className="text-sm font-medium text-foreground">Response:</p>
                              <p className="text-sm text-muted-foreground">{complaint.response}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
