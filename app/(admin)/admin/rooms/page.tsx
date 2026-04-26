"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { BedDouble, Plus, Pencil, Trash2 } from "lucide-react";
import {
  fetchAllBlocks,
  fetchAllRooms,
  insertRoom,
  updateRoom,
  deleteRoom,
  fetchRoomAssignmentsByRoom,
  assignStudentToRoom,
  fetchStudentProfiles,
} from "@/lib/supabase-data";
import { RoomGrid } from "@/components/rooms/RoomGrid";
import type { Block, Room, Profile } from "@/lib/types";

export default function AdminRoomsPage() {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [students, setStudents] = useState<Profile[]>([]);
  const [selectedBlock, setSelectedBlock] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editRoom, setEditRoomState] = useState<Room | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  const emptyForm = { blockId: "", roomNumber: "", floor: "", capacity: "2" };
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [assignStudentId, setAssignStudentId] = useState("");
  const [assignBed, setAssignBed] = useState("");
  const [assignError, setAssignError] = useState("");

  useEffect(() => {
    const load = async () => {
      const [b, r, s] = await Promise.all([fetchAllBlocks(), fetchAllRooms(), fetchStudentProfiles()]);
      setBlocks(b);
      setRooms(r);
      setStudents(s);
      setLoading(false);
    };
    void load();
  }, []);

  const filteredRooms =
    selectedBlock === "all" ? rooms : rooms.filter((r) => r.blockId === selectedBlock);

  const openAddForm = () => {
    setEditRoomState(null);
    setForm({ ...emptyForm, blockId: selectedBlock !== "all" ? selectedBlock : "" });
    setError("");
    setShowForm(true);
  };

  const openEditForm = (room: Room) => {
    setEditRoomState(room);
    setForm({
      blockId: room.blockId,
      roomNumber: room.roomNumber,
      floor: room.floor?.toString() ?? "",
      capacity: room.capacity.toString(),
    });
    setError("");
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.blockId) { setError("Select a block."); return; }
    if (!form.roomNumber.trim()) { setError("Room number is required."); return; }
    setSaving(true);
    setError("");
    const payload = {
      blockId: form.blockId,
      roomNumber: form.roomNumber.trim(),
      floor: form.floor ? Number(form.floor) : undefined,
      capacity: form.capacity ? Number(form.capacity) : 2,
    };
    const result = editRoom
      ? await updateRoom(editRoom.id, payload)
      : await insertRoom(payload);
    setSaving(false);
    if (!result.ok) { setError(result.message); return; }
    const updated = await fetchAllRooms();
    setRooms(updated);
    setShowForm(false);
  };

  const handleDelete = async (id: string) => {
    const result = await deleteRoom(id);
    if (result.ok) setRooms((prev) => prev.filter((r) => r.id !== id));
  };

  const handleAssign = async () => {
    if (!selectedRoomId || !assignStudentId) { setAssignError("Select a student."); return; }
    const result = await assignStudentToRoom({
      roomId: selectedRoomId,
      studentId: assignStudentId,
      bedNumber: assignBed ? Number(assignBed) : undefined,
    });
    if (!result.ok) { setAssignError(result.message); return; }
    setAssignStudentId("");
    setAssignBed("");
    setAssignError("");
    const updated = await fetchAllRooms();
    setRooms(updated);
  };

  return (
    <div className="min-h-screen">
      <AdminHeader title="Room Management" subtitle="Visual floor grid and student assignments" />
      <div className="p-4 lg:p-6 space-y-4">
        {/* Filters */}
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <Select value={selectedBlock} onValueChange={setSelectedBlock}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by block" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Blocks</SelectItem>
              {blocks.map((b) => (
                <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={openAddForm} className="gap-2">
            <Plus className="h-4 w-4" /> Add Room
          </Button>
        </div>

        {/* Room Grid */}
        {loading ? (
          <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
            {Array.from({ length: 16 }).map((_, i) => (
              <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        ) : filteredRooms.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center py-16">
              <BedDouble className="h-12 w-12 text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground">No rooms found. Add rooms to get started.</p>
            </CardContent>
          </Card>
        ) : (
          <RoomGrid
            rooms={filteredRooms}
            onRoomClick={(room) => setSelectedRoomId(room.id)}
            onEditRoom={openEditForm}
            onDeleteRoom={(id) => void handleDelete(id)}
          />
        )}

        {/* Room Details Panel */}
        {selectedRoomId && (() => {
          const room = rooms.find((r) => r.id === selectedRoomId);
          if (!room) return null;
          return (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Room {room.roomNumber} — {room.blockName}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div><p className="text-muted-foreground">Floor</p><p className="font-medium">{room.floor ?? "—"}</p></div>
                  <div><p className="text-muted-foreground">Capacity</p><p className="font-medium">{room.capacity}</p></div>
                  <div><p className="text-muted-foreground">Occupancy</p><p className="font-medium">{room.currentOccupancy}</p></div>
                </div>
                <div>
                  <p className="text-sm font-medium mb-2">Assign Student</p>
                  <div className="flex gap-2">
                    <Select value={assignStudentId} onValueChange={setAssignStudentId}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select student" />
                      </SelectTrigger>
                      <SelectContent>
                        {students.map((s) => (
                          <SelectItem key={s.id} value={s.id}>{s.fullName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      className="w-20"
                      placeholder="Bed #"
                      value={assignBed}
                      onChange={(e) => setAssignBed(e.target.value)}
                    />
                    <Button onClick={() => void handleAssign()}>Assign</Button>
                  </div>
                  {assignError && <p className="text-sm text-destructive mt-1">{assignError}</p>}
                </div>
              </CardContent>
            </Card>
          );
        })()}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={(o) => { if (!o) setShowForm(false); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editRoom ? "Edit Room" : "Add New Room"}</DialogTitle>
            <DialogDescription>Configure room details</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Block *</Label>
              <Select value={form.blockId} onValueChange={(v) => setForm({ ...form, blockId: v })}>
                <SelectTrigger><SelectValue placeholder="Select block" /></SelectTrigger>
                <SelectContent>
                  {blocks.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="room-number">Room Number *</Label>
                <Input id="room-number" value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} placeholder="e.g. A-101" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="room-floor">Floor</Label>
                <Input id="room-floor" type="number" value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} placeholder="e.g. 1" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="room-capacity">Capacity</Label>
              <Input id="room-capacity" type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={() => void handleSave()} disabled={saving}>
              {saving ? "Saving…" : editRoom ? "Save Changes" : "Create Room"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
