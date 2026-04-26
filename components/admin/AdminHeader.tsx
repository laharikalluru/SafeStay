"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import { NotificationBell } from "@/components/notifications/NotificationBell";

interface AdminHeaderProps {
  title: string;
  subtitle?: string;
}

export function AdminHeader({ title, subtitle }: AdminHeaderProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("Admin");

  useEffect(() => {
    const loadUser = async () => {
      const session = await getCurrentSessionUser();
      if (session?.role === "admin") {
        setDisplayName(session.fullName);
      }
    };
    void loadUser();
  }, []);

  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 lg:px-6">
      <div className="flex items-center gap-4 lg:ml-0 ml-12">
        <div>
          <h1 className="text-lg font-semibold text-foreground">{title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <NotificationBell />
        <button
          type="button"
          onClick={() => router.push("/admin/settings")}
          className="flex items-center gap-3 rounded-md p-1 transition-colors hover:bg-muted"
          aria-label="Admin profile"
        >
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary text-primary-foreground text-sm">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="hidden md:block">
            <p className="text-sm font-medium">{displayName}</p>
            <p className="text-xs text-muted-foreground">System Admin</p>
          </div>
        </button>
      </div>
    </header>
  );
}
