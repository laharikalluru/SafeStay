"use client";

import { useEffect, useState } from "react";
import { WardenHeader } from "@/components/warden-header";
import { Card, CardContent } from "@/components/ui/card";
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
  Heart,
  Clock,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import { fetchAllHealthReports, updateHealthReportWarden } from "@/lib/supabase-data";
import type { HealthReport } from "@/lib/types";

const statusColors = {
  reported: "bg-warning/10 text-warning-foreground border-warning/20",
  acknowledged: "bg-primary/10 text-primary border-primary/20",
  resolved: "bg-success/10 text-success border-success/20",
};

export default function WardenHealthPage() {
  const [reports, setReports] = useState<HealthReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedReport, setSelectedReport] = useState<HealthReport | null>(null);
  const [notes, setNotes] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [updateError, setUpdateError] = useState("");

  const reload = async () => {
    const rows = await fetchAllHealthReports();
    setReports(rows);
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await reload();
      setLoading(false);
    };
    void load();
  }, []);

  const filteredReports = reports.filter((report) => {
    const matchesSearch =
      report.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.symptoms.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || report.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleUpdateReport = async () => {
    if (!selectedReport) return;
    setUpdateError("");
    const result = await updateHealthReportWarden(selectedReport.id, {
      status: newStatus as HealthReport["status"],
      notes,
    });
    if (!result.ok) {
      setUpdateError(result.message);
      return;
    }
    setSelectedReport(null);
    setNotes("");
    setNewStatus("");
    await reload();
  };

  const openReportDialog = (report: HealthReport) => {
    setSelectedReport(report);
    setNewStatus(report.status);
    setNotes(report.notes || "");
  };

  return (
    <div className="min-h-screen">
      <WardenHeader title="Health Reports" subtitle="Monitor student health and wellness" />

      <div className="p-4 lg:p-6 space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading health reports…</p>
        ) : null}

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or symptoms..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="reported">Reported</SelectItem>
                  <SelectItem value="acknowledged">Acknowledged</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-warning-foreground">
                {reports.filter((r) => r.status === "reported").length}
              </p>
              <p className="text-sm text-muted-foreground">Reported</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-primary">
                {reports.filter((r) => r.status === "acknowledged").length}
              </p>
              <p className="text-sm text-muted-foreground">Acknowledged</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-success">
                {reports.filter((r) => r.status === "resolved").length}
              </p>
              <p className="text-sm text-muted-foreground">Resolved</p>
            </CardContent>
          </Card>
        </div>

        {/* Reports List */}
        <div className="space-y-3">
          {filteredReports.map((report) => (
            <Card key={report.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl ${
                      report.needsAmbulance
                        ? "bg-destructive/10"
                        : "bg-muted"
                    }`}>
                    <Heart
                      className={`h-5 w-5 ${
                        report.needsAmbulance
                          ? "text-destructive"
                          : "text-muted-foreground"
                      }`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold">{report.userName}</h3>
                          {report.needsAmbulance && (
                            <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">
                              Needs Ambulance
                            </Badge>
                          )}
                          <Badge variant="outline" className={statusColors[report.status]}>
                            {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            Room {report.roomNumber}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {new Date(report.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2 font-medium">
                          Symptoms: {report.symptoms}
                        </p>
                        {report.description && (
                          <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                            {report.description}
                          </p>
                        )}
                      </div>
                      <Button size="sm" onClick={() => openReportDialog(report)}>
                        Review
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {filteredReports.length === 0 && (
            <Card>
              <CardContent className="p-12 text-center">
                <CheckCircle2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No health reports found.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Review Dialog */}
      <Dialog
        open={!!selectedReport}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedReport(null);
            setUpdateError("");
          }
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Health Report Review</DialogTitle>
            <DialogDescription>
              {selectedReport?.userName} - Room {selectedReport?.roomNumber}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {updateError ? (
              <p className="text-sm text-destructive">{updateError}</p>
            ) : null}
            <div>
              <h4 className="text-sm font-medium mb-2">Symptoms</h4>
              <p className="text-sm text-muted-foreground bg-muted p-3 rounded-lg">
                {selectedReport?.symptoms}
              </p>
            </div>
            {selectedReport?.description && (
              <div>
                <h4 className="text-sm font-medium mb-2">Description</h4>
                <p className="text-sm text-muted-foreground bg-muted p-3 rounded-lg">
                  {selectedReport.description}
                </p>
              </div>
            )}
            {selectedReport?.needsAmbulance && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
                <p className="text-sm font-medium text-destructive">🚑 Ambulance Required</p>
              </div>
            )}
            <div>
              <h4 className="text-sm font-medium mb-2">Update Status</h4>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="reported">Reported</SelectItem>
                  <SelectItem value="acknowledged">Acknowledged</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <h4 className="text-sm font-medium mb-2">Medical Notes</h4>
              <Textarea
                placeholder="Add notes about treatment or recommendations..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedReport(null)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateReport}>Update Report</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
