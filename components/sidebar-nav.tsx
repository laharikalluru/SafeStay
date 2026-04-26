"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Home,
  MessageSquareWarning,
  Bell,
  FileText,
  Heart,
  MessageCircle,
  Shield,
  Settings,
  LogOut,
  AlertTriangle,
  Users,
  Menu,
  X,
  BedDouble,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const studentNavItems = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/complaints", label: "Complaints", icon: MessageSquareWarning },
  { href: "/announcements", label: "Announcements", icon: Bell },
  { href: "/outpass", label: "Outpass", icon: FileText },
  { href: "/health", label: "Health Report", icon: Heart },
  { href: "/feedback", label: "Feedback", icon: MessageCircle },
];

const wardenNavItems = [
  { href: "/warden", label: "Dashboard", icon: Home },
  { href: "/warden/complaints", label: "Complaints", icon: MessageSquareWarning },
  { href: "/warden/announcements", label: "Announcements", icon: Bell },
  { href: "/warden/outpass", label: "Outpass Requests", icon: FileText },
  { href: "/warden/visitors", label: "Visitors", icon: Users },
  { href: "/warden/health", label: "Health Reports", icon: Heart },
  { href: "/warden/feedback", label: "Feedback", icon: MessageCircle },
  { href: "/warden/rooms", label: "Room Management", icon: BedDouble },
  { href: "/warden/alerts", label: "Emergency Alerts", icon: AlertTriangle },
];

interface SidebarNavProps {
  userRole?: "student" | "warden";
}

export function SidebarNav({ userRole = "student" }: SidebarNavProps) {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  
  const navItems = userRole === "warden" ? wardenNavItems : studentNavItems;
  const settingsHref = userRole === "warden" ? "/warden/settings" : "/settings";

  return (
    <>
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 lg:hidden"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        aria-label="Toggle menu"
      >
        {isMobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </Button>

      {/* Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-40 h-full w-64 bg-sidebar text-sidebar-foreground transition-transform duration-300 lg:translate-x-0",
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <Shield className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">SafeStay</h1>
              <p className="text-xs text-sidebar-foreground/70">Hostel Management</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 px-3 py-4">
            {navItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-sidebar-primary text-sidebar-primary-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Bottom section */}
          <div className="border-t border-sidebar-border p-3">
            <Link
              href={settingsHref}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
            >
              <Settings className="h-5 w-5" />
              Settings
            </Link>
            <Link
              href="/"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
            >
              <LogOut className="h-5 w-5" />
              Sign Out
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
