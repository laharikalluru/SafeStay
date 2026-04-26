"use client";

import { useEffect, useState } from "react";
import { WardenHeader } from "@/components/warden-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BedDouble, Users, Building2 } from "lucide-react";
import { fetchAllBlocks, fetchAllRooms, fetchRoomAssignmentsByRoom } from "@/lib/supabase-data";
import { RoomGrid } from "@/components/rooms/RoomGrid";
import type { Block, Room, RoomAssignment } from "@/lib/types";

export default function WardenRoomsPage() {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedBlock, setSelectedBlock] = useState<string>("all");
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [assignments, setAssignments] = useState<RoomAssignment[]>([]);
  const [loadingAssign, setLoadingAssign] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [b, r] = await Promise.all([fetchAllBlocks(), fetchAllRooms()]);
      setBlocks(b);
      setRooms(r);
      setLoading(false);
    };
    void load();
  }, []);

  const filteredRooms =
    selectedBlock === "all" ? rooms : rooms.filter((r) => r.blockId === selectedBlock);

  const handleRoomClick = async (room: Room) => {
    setSelectedRoom(room);
    setLoadingAssign(true);
    const data = await fetchRoomAssignmentsByRoom(room.id);
    setAssignments(data);
    setLoadingAssign(false);
  };

  const totalOccupancy = filteredRooms.reduce((s, r) => s + r.currentOccupancy, 0);
  const totalCapacity = filteredRooms.reduce((s, r) => s + r.capacity, 0);

  return (
    <div className="min-h-screen">
      <WardenHeader title="Room Management" subtitle="Floor-wise occupancy overview" />
      <div className="p-4 lg:p-6 space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <Building2 className="h-8 w-8 text-primary/60" />
              <div>
                <p className="text-xs text-muted-foreground">Blocks</p>
                <p className="text-2xl font-bold">{blocks.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <BedDouble className="h-8 w-8 text-primary/60" />
              <div>
                <p className="text-xs text-muted-foreground">Rooms</p>
                <p className="text-2xl font-bold">{filteredRooms.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <Users className="h-8 w-8 text-primary/60" />
              <div>
                <p className="text-xs text-muted-foreground">Occupancy</p>
                <p className="text-2xl font-bold">{totalOccupancy}/{totalCapacity}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Block Filter */}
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

        {/* Room Grid */}
        {loading ? (
          <div className="grid grid-cols-6 gap-2">
            {Array.from({ length: 12 }).map((_, i) => <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />)}
          </div>
        ) : filteredRooms.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center py-16">
              <BedDouble className="h-12 w-12 text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground">No rooms found for this block.</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Room Grid — Click a room for details</CardTitle>
            </CardHeader>
            <CardContent>
              <RoomGrid rooms={filteredRooms} onRoomClick={(r) => void handleRoomClick(r)} />
            </CardContent>
          </Card>
        )}

        {/* Selected Room Panel */}
        {selectedRoom && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                Room {selectedRoom.roomNumber} — {selectedRoom.blockName}
              </CardTitle>
              <CardDescription>
                Floor {selectedRoom.floor ?? "—"} · {selectedRoom.currentOccupancy}/{selectedRoom.capacity} occupied
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingAssign ? (
                <div className="space-y-2">
                  <div className="h-10 bg-muted rounded animate-pulse" />
                  <div className="h-10 bg-muted rounded animate-pulse" />
                </div>
              ) : assignments.length === 0 ? (
                <p className="text-sm text-muted-foreground">No students currently assigned to this room.</p>
              ) : (
                <div className="space-y-2">
                  {assignments.map((a) => (
                    <div key={a.id} className="flex items-center gap-3 p-2.5 rounded-lg border">
                      <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                        {(a.studentName ?? "?").slice(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">{a.studentName ?? "Unknown"}</p>
                        <p className="text-xs text-muted-foreground">
                          Assigned {a.assignedAt.toLocaleDateString()}
                          {a.bedNumber ? ` · Bed ${a.bedNumber}` : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
