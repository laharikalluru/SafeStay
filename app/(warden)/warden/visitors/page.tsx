"use client";

import { useEffect, useState } from "react";
import { WardenHeader } from "@/components/warden-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Plus,
  Clock,
  User,
  Phone,
  MapPin,
  LogIn,
  LogOut,
} from "lucide-react";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import {
  checkOutVisitor,
  fetchAllVisitors,
  insertVisitor,
} from "@/lib/supabase-data";
import type { Visitor } from "@/lib/types";

export default function WardenVisitorsPage() {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [newVisitor, setNewVisitor] = useState({
    name: "",
    phone: "",
    purpose: "",
    studentName: "",
    roomNumber: "",
    relationship: "",
  });

  const reload = async () => {
    const rows = await fetchAllVisitors();
    setVisitors(rows);
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await reload();
      setLoading(false);
    };
    void load();
  }, []);

  const filteredVisitors = visitors.filter((visitor) => {
    const matchesSearch =
      visitor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      visitor.studentName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || visitor.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCheckOut = async (visitorId: string) => {
    const result = await checkOutVisitor(visitorId);
    if (!result.ok) return;
    await reload();
  };

  const handleAddVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    if (!newVisitor.relationship.trim()) {
      setSubmitError("Please select a relationship.");
      return;
    }

    const session = await getCurrentSessionUser();
    if (!session || session.role !== "warden") {
      setSubmitError("You must be signed in as a warden to log visitors.");
      return;
    }

    const result = await insertVisitor({
      visitorName: newVisitor.name,
      phone: newVisitor.phone,
      purpose: newVisitor.purpose,
      studentName: newVisitor.studentName,
      roomNumber: newVisitor.roomNumber,
      relationship: newVisitor.relationship,
      loggedByName: session.fullName,
    });

    if (!result.ok) {
      setSubmitError(result.message);
      return;
    }

    setShowNewDialog(false);
    setNewVisitor({
      name: "",
      phone: "",
      purpose: "",
      studentName: "",
      roomNumber: "",
      relationship: "",
    });
    await reload();
  };

  return (
    <div className="min-h-screen">
      <WardenHeader title="Visitor Management" subtitle="Track and manage hostel visitors" />

      <div className="p-4 lg:p-6 space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading visitors…</p>
        ) : null}

        {/* Header Actions */}
        <div className="flex flex-col md:flex-row gap-4 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by visitor or student name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Visitors</SelectItem>
                <SelectItem value="checked-in">Checked In</SelectItem>
                <SelectItem value="checked-out">Checked Out</SelectItem>
              </SelectContent>
            </Select>
            <Dialog
              open={showNewDialog}
              onOpenChange={(open) => {
                setShowNewDialog(open);
                if (!open) setSubmitError("");
              }}
            >
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Log Visitor
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Log New Visitor</DialogTitle>
                  <DialogDescription>
                    Enter visitor details for check-in
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddVisitor} className="space-y-4">
                  {submitError ? (
                    <p className="text-sm text-destructive">{submitError}</p>
                  ) : null}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="visitorName">Visitor Name</Label>
                      <Input
                        id="visitorName"
                        placeholder="Enter name"
                        value={newVisitor.name}
                        onChange={(e) =>
                          setNewVisitor({ ...newVisitor, name: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        placeholder="+91 XXXXX XXXXX"
                        value={newVisitor.phone}
                        onChange={(e) =>
                          setNewVisitor({ ...newVisitor, phone: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="studentName">Student Name</Label>
                      <Input
                        id="studentName"
                        placeholder="Student being visited"
                        value={newVisitor.studentName}
                        onChange={(e) =>
                          setNewVisitor({ ...newVisitor, studentName: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="roomNumber">Room Number</Label>
                      <Input
                        id="roomNumber"
                        placeholder="e.g., A-201"
                        value={newVisitor.roomNumber}
                        onChange={(e) =>
                          setNewVisitor({ ...newVisitor, roomNumber: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="relationship">Relationship</Label>
                    <Select
                      value={newVisitor.relationship || undefined}
                      onValueChange={(value) =>
                        setNewVisitor({ ...newVisitor, relationship: value })
                      }
                      required
                    >
                      <SelectTrigger id="relationship">
                        <SelectValue placeholder="Select relationship" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Father">Father</SelectItem>
                        <SelectItem value="Mother">Mother</SelectItem>
                        <SelectItem value="Brother">Brother</SelectItem>
                        <SelectItem value="Sister">Sister</SelectItem>
                        <SelectItem value="Guardian">Guardian</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="purpose">Purpose of Visit</Label>
                    <Input
                      id="purpose"
                      placeholder="e.g., Meeting daughter"
                      value={newVisitor.purpose}
                      onChange={(e) =>
                        setNewVisitor({ ...newVisitor, purpose: e.target.value })
                      }
                      required
                    />
                  </div>
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowNewDialog(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit">
                      <LogIn className="h-4 w-4 mr-2" />
                      Check In
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-primary">
                {visitors.filter((v) => v.status === "checked-in").length}
              </p>
              <p className="text-sm text-muted-foreground">Currently In Hostel</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-muted-foreground">
                {visitors.filter((v) => v.status === "checked-out").length}
              </p>
              <p className="text-sm text-muted-foreground">Checked Out (all time)</p>
            </CardContent>
          </Card>
        </div>

        {/* Visitors List */}
        <div className="space-y-3">
          {filteredVisitors.map((visitor) => (
            <Card key={visitor.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div
                    className={`p-3 rounded-xl ${
                      visitor.status === "checked-in"
                        ? "bg-success/10"
                        : "bg-muted"
                    }`}
                  >
                    <User
                      className={`h-5 w-5 ${
                        visitor.status === "checked-in"
                          ? "text-success"
                          : "text-muted-foreground"
                      }`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold">{visitor.name}</h3>
                          <Badge
                            variant="outline"
                            className={
                              visitor.status === "checked-in"
                                ? "bg-success/10 text-success border-success/20"
                                : "bg-muted text-muted-foreground"
                            }
                          >
                            {visitor.status === "checked-in" ? "In Hostel" : "Checked Out"}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Phone className="h-4 w-4" />
                            <span>{visitor.phone}</span>
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <MapPin className="h-4 w-4" />
                            <span>
                              {visitor.studentName} - Room {visitor.roomNumber}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <User className="h-4 w-4" />
                            <span>{visitor.relationship}</span>
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            <span>
                              In:{" "}
                              {visitor.checkInTime.toLocaleTimeString("en-IN", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                              {visitor.checkOutTime &&
                                ` | Out: ${visitor.checkOutTime.toLocaleTimeString(
                                  "en-IN",
                                  { hour: "2-digit", minute: "2-digit" }
                                )}`}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          <span className="font-medium">Purpose:</span> {visitor.purpose}
                        </p>
                        {visitor.loggedByName ? (
                          <p className="text-xs text-muted-foreground">
                            Logged by {visitor.loggedByName}
                          </p>
                        ) : null}
                      </div>
                      {visitor.status === "checked-in" && (
                        <Button size="sm" onClick={() => void handleCheckOut(visitor.id)}>
                          <LogOut className="h-4 w-4 mr-1" />
                          Check Out
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {!loading && filteredVisitors.length === 0 && (
            <Card>
              <CardContent className="p-12 text-center">
                <User className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No visitors found.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
