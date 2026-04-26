"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { currentUser } from "@/lib/mock-data";
import { SOSButton } from "@/components/sos-button";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import { NotificationBell } from "@/components/notifications/NotificationBell";

interface DashboardHeaderProps {
  title: string;
  subtitle?: string;
  showSOS?: boolean;
}

export function DashboardHeader({ title, subtitle, showSOS = true }: DashboardHeaderProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(currentUser.name);
  const [roomNumber, setRoomNumber] = useState(currentUser.roomNumber);

  useEffect(() => {
    const loadSessionUser = async () => {
      const session = await getCurrentSessionUser();
      if (session?.role === "student") {
        setDisplayName(session.fullName);
        setRoomNumber(session.roomNumber ?? currentUser.roomNumber);
      }
    };
    void loadSessionUser();
  }, []);

  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 lg:px-6">
      <div className="flex items-center gap-4 lg:ml-0 ml-12">
        <div>
          <h1 className="text-lg font-semibold text-foreground">{title}</h1>
          {subtitle && (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Search - hidden on mobile */}
        <div className="relative hidden md:block">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search..."
            className="w-64 pl-8"
          />
        </div>

        {/* SOS Button */}
        {showSOS && <SOSButton />}

        {/* Notifications */}
        <NotificationBell />

        {/* User Avatar */}
        <button
          type="button"
          onClick={() => router.push("/settings")}
          className="flex items-center gap-3 rounded-md p-1 transition-colors hover:bg-muted"
          aria-label="Open profile settings"
        >
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary text-primary-foreground text-sm">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="hidden md:block">
            <p className="text-sm font-medium">{displayName}</p>
            <p className="text-xs text-muted-foreground">Room {roomNumber}</p>
          </div>
        </button>
      </div>
    </header>
  );
}
