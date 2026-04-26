"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Check, CheckCheck, Package, MessageSquare, Heart, AlertTriangle, Megaphone } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import { safeGetUser } from "@/lib/supabase-auth-utils";
import {
  fetchMyNotifications,
  fetchMyUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/supabase-data";
import type { Notification, NotificationType } from "@/lib/types";

function notificationIcon(type: NotificationType) {
  switch (type) {
    case "outpass_approved":
    case "outpass_rejected":
      return Package;
    case "complaint_update":
      return MessageSquare;
    case "health_update":
      return Heart;
    case "sos_alert":
    case "emergency_broadcast":
      return AlertTriangle;
    case "announcement":
      return Megaphone;
    default:
      return Bell;
  }
}

function notificationColor(type: NotificationType): string {
  switch (type) {
    case "outpass_approved":
      return "bg-green-500/10 text-green-600";
    case "outpass_rejected":
      return "bg-destructive/10 text-destructive";
    case "complaint_update":
      return "bg-primary/10 text-primary";
    case "health_update":
      return "bg-pink-500/10 text-pink-600";
    case "sos_alert":
    case "emergency_broadcast":
      return "bg-destructive/10 text-destructive";
    case "announcement":
      return "bg-yellow-500/10 text-yellow-600";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Load initial count
  useEffect(() => {
    const init = async () => {
      const count = await fetchMyUnreadNotificationCount();
      setUnreadCount(count);

      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;
      const user = await safeGetUser(supabase);
      if (user) setUserId(user.id);
    };
    void init();
  }, []);

  // Supabase Realtime subscription
  useEffect(() => {
    if (!userId) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            user_id: string;
            title: string;
            message: string | null;
            type: string;
            read: boolean;
            link: string | null;
            created_at: string;
          };
          const newNotif: Notification = {
            id: row.id,
            userId: row.user_id,
            title: row.title,
            message: row.message ?? undefined,
            type: row.type as NotificationType,
            read: row.read,
            link: row.link ?? undefined,
            createdAt: new Date(row.created_at),
          };
          setNotifications((prev) => [newNotif, ...prev].slice(0, 10));
          setUnreadCount((c) => c + 1);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  // Close panel on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleOpen = async () => {
    if (!open) {
      setLoading(true);
      const data = await fetchMyNotifications(10);
      setNotifications(data);
      setLoading(false);
    }
    setOpen((v) => !v);
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const handleClickNotif = async (notif: Notification) => {
    if (!notif.read) {
      await markNotificationRead(notif.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setOpen(false);
    if (notif.link) router.push(notif.link);
  };

  return (
    <div className="relative" ref={panelRef}>
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => void handleOpen()}
        aria-label="Open notifications"
        id="notification-bell-btn"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border bg-popover shadow-xl z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <h3 className="font-semibold text-sm">Notifications</h3>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => void handleMarkAll()}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </Button>
            )}
          </div>

          {/* List */}
          <ScrollArea className="h-80">
            {loading ? (
              <div className="flex flex-col gap-2 p-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 rounded-lg bg-muted animate-pulse" />
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Bell className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">No notifications yet</p>
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {notifications.map((notif) => {
                  const Icon = notificationIcon(notif.type);
                  const color = notificationColor(notif.type);
                  const isSosPriority = notif.type === "sos_alert";
                  return (
                    <button
                      key={notif.id}
                      className={`w-full flex items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted ${!notif.read ? "bg-primary/5" : ""} ${isSosPriority ? "border border-destructive/20 bg-destructive/5 hover:bg-destructive/10" : ""}`}
                      onClick={() => void handleClickNotif(notif)}
                    >
                      <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${color}`}>
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className={`text-sm font-medium truncate ${!notif.read ? "text-foreground" : "text-muted-foreground"}`}>
                            {notif.title}
                          </p>
                          {!notif.read && (
                            <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                          )}
                        </div>
                        {notif.message && (
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                            {notif.message}
                          </p>
                        )}
                        <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                          {formatDistanceToNow(notif.createdAt, { addSuffix: true })}
                        </p>
                      </div>
                      {notif.read && (
                        <Check className="h-3 w-3 text-muted-foreground/40 mt-1 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </div>
      )}
    </div>
  );
}
