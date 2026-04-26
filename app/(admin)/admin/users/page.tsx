"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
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
import { Label } from "@/components/ui/label";
import { Search, UserCheck, UserX, Pencil } from "lucide-react";
import {
  fetchAllProfiles,
  fetchAllBlocks,
  fetchRoomsByBlock,
  assignStudentToRoom,
  updateBlock,
  updateProfileStatus,
  updateProfileAdmin,
} from "@/lib/supabase-data";
import { insertAuditLog } from "@/lib/supabase-data";
import type { Block, Profile, Room, UserRole } from "@/lib/types";
import { getCurrentSessionUser } from "@/lib/supabase-auth";

export default function AdminUsersPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [filtered, setFiltered] = useState<Profile[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [loading, setLoading] = useState(true);
  const [editProfile, setEditProfile] = useState<Profile | null>(null);
  const [editName, setEditName] = useState("");
  const [editRoom, setEditRoom] = useState(""); // legacy/manual room number
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [assignBlockId, setAssignBlockId] = useState<string>("none");
  const [assignRoomId, setAssignRoomId] = useState<string>("none");
  const [assignBed, setAssignBed] = useState<string>("");
  const [wardenBlockId, setWardenBlockId] = useState<string>("none");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [actorName, setActorName] = useState("Admin");

  useEffect(() => {
    const load = async () => {
      const [data, session, b] = await Promise.all([
        fetchAllProfiles(),
        getCurrentSessionUser(),
        fetchAllBlocks(),
      ]);
      setProfiles(data);
      setFiltered(data);
      setBlocks(b);
      if (session) setActorName(session.fullName);
      setLoading(false);
    };
    void load();
  }, []);

  useEffect(() => {
    let data = profiles;
    if (roleFilter !== "all") data = data.filter((p) => p.role === roleFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      data = data.filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          (p.roomNumber ?? "").toLowerCase().includes(q)
      );
    }
    setFiltered(data);
  }, [search, roleFilter, profiles]);

  const handleToggleStatus = async (profile: Profile) => {
    const newStatus = !profile.isActive;
    const result = await updateProfileStatus(profile.id, newStatus);
    if (result.ok) {
      setProfiles((prev) =>
        prev.map((p) => (p.id === profile.id ? { ...p, isActive: newStatus } : p))
      );
      void insertAuditLog({
        actorName,
        action: newStatus ? "Account reactivated" : "Account deactivated",
        tableName: "profiles",
        recordId: profile.id,
        newValues: { is_active: newStatus },
      });
    }
  };

  const openEdit = (profile: Profile) => {
    setEditProfile(profile);
    setEditName(profile.fullName);
    setEditRoom(profile.roomNumber ?? "");
    setAssignBlockId(profile.blockId ?? "none");
    setAssignRoomId(profile.roomId ?? "none");
    setAssignBed("");
    setWardenBlockId(profile.blockId ?? "none");
    setRooms([]);
    setError("");
  };

  useEffect(() => {
    const loadRooms = async () => {
      if (!editProfile) return;
      const blockIdToLoad =
        editProfile.role === "student"
          ? assignBlockId
          : editProfile.role === "warden"
            ? wardenBlockId
            : "none";
      if (!blockIdToLoad || blockIdToLoad === "none") {
        setRooms([]);
        return;
      }
      const r = await fetchRoomsByBlock(blockIdToLoad);
      setRooms(r);
    };
    void loadRooms();
  }, [assignBlockId, wardenBlockId, editProfile]);

  const handleSaveEdit = async () => {
    if (!editProfile) return;
    setSaving(true);
    setError("");

    // Always update name (and status when approving).
    const baseProfileUpdate = await updateProfileAdmin(editProfile.id, {
      fullName: editName,
      // keep supporting manual room number edits, but prefer real room assignment.
      roomNumber: editRoom || null,
      status:
        editProfile.role === "warden" && (editProfile.status ?? "active") === "pending_approval"
          ? "active"
          : undefined,
      blockId:
        editProfile.role === "student"
          ? (assignBlockId !== "none" ? assignBlockId : null)
          : editProfile.role === "warden"
            ? (wardenBlockId !== "none" ? wardenBlockId : null)
            : undefined,
      roomId:
        editProfile.role === "student"
          ? (assignRoomId !== "none" ? assignRoomId : null)
          : undefined,
    });
    if (!baseProfileUpdate.ok) {
      setSaving(false);
      setError(baseProfileUpdate.message);
      return;
    }

    // Student room assignment (creates room_assignments + syncs profile via supabase-data helper).
    if (editProfile.role === "student" && assignRoomId !== "none") {
      const resultAssign = await assignStudentToRoom({
        studentId: editProfile.id,
        roomId: assignRoomId,
        bedNumber: assignBed.trim() ? Number(assignBed) : undefined,
      });
      if (!resultAssign.ok) {
        setSaving(false);
        setError(resultAssign.message);
        return;
      }
    }

    // Warden block assignment (also update blocks.warden_id).
    if (editProfile.role === "warden" && wardenBlockId !== "none") {
      const resBlock = await updateBlock(wardenBlockId, { wardenId: editProfile.id });
      if (!resBlock.ok) {
        setSaving(false);
        setError(resBlock.message);
        return;
      }
    }

    setSaving(false);
    const updatedAll = await fetchAllProfiles();
    setProfiles(updatedAll);
    void insertAuditLog({
      actorName,
      action: "Profile updated",
      tableName: "profiles",
      recordId: editProfile.id,
      oldValues: { full_name: editProfile.fullName, room_number: editProfile.roomNumber },
      newValues: {
        full_name: editName,
        room_number: editRoom,
        block_id: editProfile.role === "student" ? (assignBlockId !== "none" ? assignBlockId : null) : undefined,
        room_id: editProfile.role === "student" ? (assignRoomId !== "none" ? assignRoomId : null) : undefined,
        status: editProfile.role === "warden" ? "active" : undefined,
      },
    });
    setEditProfile(null);
  };

  return (
    <div className="min-h-screen">
      <AdminHeader title="User Management" subtitle="View and manage all accounts" />
      <div className="p-4 lg:p-6 space-y-4">
        {/* Filters */}
        <Card>
          <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or room..."
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as "all" | UserRole)}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="student">Student</SelectItem>
                <SelectItem value="warden">Warden</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {filtered.length} User{filtered.length !== 1 ? "s" : ""}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="space-y-2 p-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-14 rounded-lg bg-muted animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden md:table-cell">Email</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Role</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden sm:table-cell">Room</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((profile) => (
                      <tr key={profile.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                              {profile.fullName.slice(0, 2).toUpperCase()}
                            </div>
                            <span className="font-medium truncate max-w-[120px]">{profile.fullName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell text-muted-foreground truncate max-w-[180px]">
                          {profile.email}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={
                            profile.role === "warden" ? "bg-primary/10 text-primary border-primary/20" :
                            profile.role === "admin" ? "bg-purple-500/10 text-purple-600 border-purple-200" :
                            "bg-muted text-muted-foreground"
                          }>
                            {profile.role}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">
                          {profile.roomNumber ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Badge
                              variant={profile.isActive ? "outline" : "destructive"}
                              className={profile.isActive ? "bg-green-500/10 text-green-600 border-green-200" : ""}
                            >
                              {profile.isActive ? "Active" : "Inactive"}
                            </Badge>
                            {profile.role === "warden" && (profile.status ?? "active") === "pending_approval" ? (
                              <Badge variant="outline" className="bg-yellow-500/10 text-yellow-700 border-yellow-300 dark:text-yellow-400">
                                Pending approval
                              </Badge>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => openEdit(profile)}
                              title="Edit profile"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            {profile.role !== "admin" && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className={`h-7 w-7 ${profile.isActive ? "text-destructive hover:text-destructive" : "text-green-600 hover:text-green-600"}`}
                                onClick={() => void handleToggleStatus(profile)}
                                title={profile.isActive ? "Deactivate account" : "Reactivate account"}
                              >
                                {profile.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filtered.length === 0 && (
                  <p className="text-center py-8 text-muted-foreground text-sm">No users found</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editProfile} onOpenChange={(o) => { if (!o) setEditProfile(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
            <DialogDescription>Update user profile information</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Full Name</Label>
              <Input id="edit-name" value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>

            {editProfile?.role === "warden" ? (
              <div className="space-y-2">
                <Label>Warden Approval / Block</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg border p-3">
                    <p className="text-xs text-muted-foreground">Status</p>
                    <p className="text-sm font-medium capitalize">{editProfile.status ?? "active"}</p>
                    {(editProfile.status ?? "active") === "pending_approval" ? (
                      <p className="text-xs text-muted-foreground mt-1">Saving will approve this warden.</p>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    <Select value={wardenBlockId} onValueChange={setWardenBlockId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Assign block (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">— No block —</SelectItem>
                        {blocks.map((b) => (
                          <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="edit-room">Room Number</Label>
              <Input id="edit-room" value={editRoom} onChange={(e) => setEditRoom(e.target.value)} placeholder="e.g. A-101" />
            </div>

            {editProfile?.role === "student" ? (
              <div className="space-y-2">
                <Label>Assign Student (Block / Room)</Label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Select value={assignBlockId} onValueChange={(v) => { setAssignBlockId(v); setAssignRoomId("none"); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select block" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">— Select block —</SelectItem>
                      {blocks.map((b) => (
                        <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                    value={assignRoomId}
                    onValueChange={setAssignRoomId}
                    disabled={assignBlockId === "none"}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={assignBlockId === "none" ? "Select block first" : "Select room"} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">— No room —</SelectItem>
                      {rooms.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.roomNumber} (Floor {r.floor ?? "—"}) · {r.currentOccupancy}/{r.capacity}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="space-y-1.5">
                    <Label htmlFor="bed-number">Bed (optional)</Label>
                    <Input
                      id="bed-number"
                      type="number"
                      value={assignBed}
                      onChange={(e) => setAssignBed(e.target.value)}
                      placeholder="e.g. 1"
                      disabled={assignRoomId === "none"}
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Selecting a room will create a room assignment and automatically set the student’s profile block/room IDs.
                </p>
              </div>
            ) : null}

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditProfile(null)}>Cancel</Button>
            <Button onClick={() => void handleSaveEdit()} disabled={saving}>
              {saving ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
