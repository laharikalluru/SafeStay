"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Room } from "@/lib/types";

interface RoomGridProps {
  rooms: Room[];
  onRoomClick?: (room: Room) => void;
  onEditRoom?: (room: Room) => void;
  onDeleteRoom?: (id: string) => void;
}

function occupancyClass(room: Room): string {
  if (room.capacity === 0) return "bg-muted border-muted text-muted-foreground";
  const ratio = room.currentOccupancy / room.capacity;
  if (ratio >= 1) return "bg-destructive/10 border-destructive/30 text-destructive";
  if (ratio >= 0.5) return "bg-yellow-500/10 border-yellow-400/40 text-yellow-700 dark:text-yellow-400";
  return "bg-green-500/10 border-green-400/40 text-green-700 dark:text-green-400";
}

function occupancyLabel(room: Room): string {
  if (room.capacity === 0) return "N/A";
  const ratio = room.currentOccupancy / room.capacity;
  if (ratio >= 1) return "Full";
  if (ratio >= 0.5) return "Partial";
  return "Open";
}

/** Groups rooms by floor */
function groupByFloor(rooms: Room[]): Map<number | undefined, Room[]> {
  const map = new Map<number | undefined, Room[]>();
  for (const r of rooms) {
    const floor = r.floor;
    if (!map.has(floor)) map.set(floor, []);
    map.get(floor)!.push(r);
  }
  return map;
}

export function RoomGrid({ rooms, onRoomClick, onEditRoom, onDeleteRoom }: RoomGridProps) {
  const byFloor = groupByFloor(rooms);
  const floors = Array.from(byFloor.keys()).sort((a, b) => {
    if (a === undefined) return 1;
    if (b === undefined) return -1;
    return a - b;
  });

  return (
    <div className="space-y-6">
      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-green-500/20 border border-green-400/40 inline-block" /> Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-yellow-500/20 border border-yellow-400/40 inline-block" /> Partial
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-destructive/20 border border-destructive/30 inline-block" /> Full
        </span>
      </div>

      {floors.map((floor) => (
        <div key={floor ?? "unassigned"}>
          <h3 className="text-sm font-semibold text-muted-foreground mb-2">
            {floor !== undefined ? `Floor ${floor}` : "Unassigned Floor"}
          </h3>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
            {byFloor.get(floor)!.map((room) => (
              <div
                key={room.id}
                className={`relative group rounded-lg border-2 p-2 cursor-pointer transition-all hover:scale-105 hover:shadow-md ${occupancyClass(room)}`}
                onClick={() => onRoomClick?.(room)}
                title={`Room ${room.roomNumber} — ${room.currentOccupancy}/${room.capacity} · ${occupancyLabel(room)}`}
              >
                <p className="text-xs font-bold text-center truncate">{room.roomNumber}</p>
                <p className="text-[10px] text-center opacity-70">{room.currentOccupancy}/{room.capacity}</p>

                {/* Hover actions */}
                <div className="absolute -top-2 -right-2 hidden group-hover:flex gap-0.5">
                  {onEditRoom && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onEditRoom(room); }}
                      className="h-5 w-5 rounded-full bg-background border shadow-sm flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-colors"
                    >
                      <Pencil className="h-2.5 w-2.5" />
                    </button>
                  )}
                  {onDeleteRoom && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onDeleteRoom(room.id); }}
                      className="h-5 w-5 rounded-full bg-background border shadow-sm flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground transition-colors"
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
