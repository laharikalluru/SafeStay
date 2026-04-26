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
  Clock,
  CheckCircle2,
  XCircle,
  MapPin,
  Phone,
  Calendar,
  User,
  ScanLine,
} from "lucide-react";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import { fetchAllOutpasses, updateOutpassWarden, insertNotification, insertAuditLog, fetchOutpassById } from "@/lib/supabase-data";
import type { Outpass } from "@/lib/types";

const statusColors = {
  pending: "bg-warning/10 text-warning-foreground border-warning/20",
  approved: "bg-success/10 text-success border-success/20",
  rejected: "bg-destructive/10 text-destructive border-destructive/20",
};

export default function WardenOutpassPage() {
  const [outpasses, setOutpasses] = useState<Outpass[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = async () => {
    const rows = await fetchAllOutpasses();
    setOutpasses(rows);
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await reload();
      setLoading(false);
    };
    void load();
  }, []);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOutpass, setSelectedOutpass] = useState<Outpass | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectDialog, setShowRejectDialog] = useState(false);

  // Verify outpass state
  const [verifyId, setVerifyId] = useState("");
  const [verifyResult, setVerifyResult] = useState<Outpass | null | "not_found">(null);
  const [verifying, setVerifying] = useState(false);

  const handleVerify = async () => {
    const trimmed = verifyId.trim();
    if (!trimmed) return;
    setVerifying(true);
    setVerifyResult(null);
    const result = await fetchOutpassById(trimmed);
    setVerifyResult(result ?? "not_found");
    setVerifying(false);
  };

  const isValidPass = verifyResult && verifyResult !== "not_found" && verifyResult.status === "approved";

  const filteredOutpasses = outpasses.filter((outpass) => {
    const matchesSearch =
      outpass.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      outpass.destination.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || outpass.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleApprove = async (outpass: Outpass) => {
    const session = await getCurrentSessionUser();
    const wardenName = session?.role === "warden" ? session.fullName : "Warden";

    const result = await updateOutpassWarden(outpass.id, {
      status: "approved",
      wardenName,
    });
    if (!result.ok) return;
    // Notify student
    void insertNotification({
      userId: outpass.userId,
      title: "Outpass Approved ✓",
      message: `Your outpass to ${outpass.destination} has been approved by ${wardenName}.`,
      type: "outpass_approved",
      link: "/outpass",
    });
    void insertAuditLog({
      actorName: wardenName,
      action: "Outpass approved",
      tableName: "outpasses",
      recordId: outpass.id,
      newValues: { status: "approved" },
    });
    await reload();
  };

  const handleReject = async () => {
    if (!selectedOutpass) return;
    const session = await getCurrentSessionUser();
    const wardenName = session?.fullName ?? "Warden";

    const result = await updateOutpassWarden(selectedOutpass.id, {
      status: "rejected",
      remarks: rejectionReason.trim(),
    });
    if (!result.ok) return;

    // Notify student
    void insertNotification({
      userId: selectedOutpass.userId,
      title: "Outpass Rejected",
      message: `Your outpass to ${selectedOutpass.destination} was rejected. Reason: ${rejectionReason.trim() || "No reason provided"}`,
      type: "outpass_rejected",
      link: "/outpass",
    });
    void insertAuditLog({
      actorName: wardenName,
      action: "Outpass rejected",
      tableName: "outpasses",
      recordId: selectedOutpass.id,
      newValues: { status: "rejected", remarks: rejectionReason.trim() },
    });
    setShowRejectDialog(false);
    setSelectedOutpass(null);
    setRejectionReason("");
    await reload();
  };

  const openRejectDialog = (outpass: Outpass) => {
    setSelectedOutpass(outpass);
    setShowRejectDialog(true);
  };

  return (
    <div className="min-h-screen">
      <WardenHeader title="Outpass Management" subtitle="Review and approve student leave requests" />

      <div className="p-4 lg:p-6 space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading outpass requests…</p>
        ) : null}

        {/* ── Verify Outpass at Gate ── */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <ScanLine className="h-5 w-5 text-primary" />
              <h2 className="font-semibold">Verify Outpass at Gate</h2>
            </div>
            <div className="flex gap-2">
              <Input
                id="verify-outpass-id"
                placeholder="Paste outpass ID…"
                value={verifyId}
                onChange={(e) => setVerifyId(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") void handleVerify(); }}
                className="flex-1 font-mono text-sm"
              />
              <Button
                onClick={() => void handleVerify()}
                disabled={verifying || !verifyId.trim()}
              >
                {verifying ? "Checking…" : "Verify"}
              </Button>
            </div>

            {verifyResult && verifyResult !== "not_found" && (
              <div className={`mt-3 rounded-lg border p-4 ${
                isValidPass
                  ? "border-success/30 bg-success/5"
                  : "border-destructive/30 bg-destructive/5"
              }`}>
                <div className="flex items-center gap-2 mb-2">
                  {isValidPass ? (
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  ) : (
                    <XCircle className="h-5 w-5 text-destructive" />
                  )}
                  <span className={`font-bold text-sm ${
                    isValidPass ? "text-success" : "text-destructive"
                  }`}>
                    {isValidPass ? "✅ VALID OUTPASS" : "❌ INVALID — Status: " + verifyResult.status.toUpperCase()}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                  <div><span className="text-muted-foreground">Student: </span><span className="font-medium">{verifyResult.userName}</span></div>
                  <div><span className="text-muted-foreground">Room: </span><span className="font-medium">{verifyResult.roomNumber}</span></div>
                  <div><span className="text-muted-foreground">Destination: </span><span className="font-medium">{verifyResult.destination}</span></div>
                  <div><span className="text-muted-foreground">Approved by: </span><span className="font-medium">{verifyResult.approvedBy ?? "—"}</span></div>
                  <div><span className="text-muted-foreground">Departure: </span><span className="font-medium">{new Date(verifyResult.departureDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span></div>
                  <div><span className="text-muted-foreground">Return: </span><span className="font-medium">{new Date(verifyResult.returnDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span></div>
                </div>
              </div>
            )}

            {verifyResult === "not_found" && (
              <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 flex items-center gap-2">
                <XCircle className="h-5 w-5 text-destructive" />
                <span className="text-sm font-medium text-destructive">❌ INVALID — No outpass found with this ID</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or destination..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[160px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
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
                {outpasses.filter((o) => o.status === "pending").length}
              </p>
              <p className="text-sm text-muted-foreground">Pending</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-success">
                {outpasses.filter((o) => o.status === "approved").length}
              </p>
              <p className="text-sm text-muted-foreground">Approved</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-destructive">
                {outpasses.filter((o) => o.status === "rejected").length}
              </p>
              <p className="text-sm text-muted-foreground">Rejected</p>
            </CardContent>
          </Card>
        </div>

        {/* Outpass List */}
        <div className="space-y-3">
          {filteredOutpasses.map((outpass) => (
            <Card key={outpass.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{outpass.userName}</h3>
                          <span className="text-sm text-muted-foreground">
                            Room {outpass.roomNumber}
                          </span>
                          <Badge variant="outline" className={statusColors[outpass.status]}>
                            {outpass.status}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <MapPin className="h-4 w-4" />
                            <span>{outpass.destination}</span>
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Phone className="h-4 w-4" />
                            <span>{outpass.parentPhone ?? "—"}</span>
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            <span>
                              {new Date(outpass.departureDate).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                              })}{" "}
                              -{" "}
                              {new Date(outpass.returnDate).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                              })}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            <span>
                              {outpass.departureTime} - {outpass.returnTime}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          <span className="font-medium">Purpose:</span> {outpass.purpose}
                        </p>
                      </div>
                      {outpass.status === "pending" && (
                        <div className="flex gap-2 flex-shrink-0">
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-destructive border-destructive/30 hover:bg-destructive/10"
                            onClick={() => openRejectDialog(outpass)}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                          <Button size="sm" onClick={() => handleApprove(outpass)}>
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {filteredOutpasses.length === 0 && (
            <Card>
              <CardContent className="p-12 text-center">
                <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No outpass requests found.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Outpass Request</DialogTitle>
            <DialogDescription>
              Rejecting request from {selectedOutpass?.userName} for {selectedOutpass?.destination}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">
                Reason for Rejection
              </label>
              <Textarea
                placeholder="Enter reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={!rejectionReason.trim()}
            >
              Reject Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
