"use client";

import { useEffect, useState } from "react";
import { DashboardHeader } from "@/components/dashboard-header";
import { WardenHeader } from "@/components/warden-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { getCurrentSessionUser, type AuthRole } from "@/lib/supabase-auth";
import { fetchMyRoomAssignment } from "@/lib/supabase-data";
import { useTheme } from "next-themes";

const STORAGE_KEY = "safestay_settings";

type SettingsState = {
  darkMode: boolean;
  emailNotifications: boolean;
  showOnlyUrgent: boolean;
};

const DEFAULT_SETTINGS: SettingsState = {
  darkMode: false,
  emailNotifications: true,
  showOnlyUrgent: false,
};

type SettingsPageContentProps = {
  role: AuthRole;
};

export function SettingsPageContent({ role }: SettingsPageContentProps) {
  const { setTheme } = useTheme();
  const [settings, setSettings] = useState<SettingsState>(DEFAULT_SETTINGS);
  const [displayName, setDisplayName] = useState(role === "warden" ? "Warden" : "Student");
  const [profileInfo, setProfileInfo] = useState({
    email: "Not available",
    registrationNumber: "Not available",
    academicYear: "Not available",
    phone: "Not available",
    roomNumber: "Not assigned",
    roomId: "Not assigned",
    blockId: "Not assigned",
    blockName: "Not assigned",
    profileStatus: "active",
  });

  const deriveAcademicYear = (registrationNumber?: string) => {
    if (!registrationNumber) return "Not available";
    const match = registrationNumber.match(/(\d{2})/);
    if (!match) return "Not available";
    const startYear = Number(`20${match[1]}`);
    if (Number.isNaN(startYear)) return "Not available";
    const nowYear = new Date().getFullYear();
    const yearNo = Math.max(1, Math.min(4, nowYear - startYear + 1));
    return `Year ${yearNo}`;
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setSettings(JSON.parse(stored));
      }
    } catch {
      setSettings(DEFAULT_SETTINGS);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    setTheme(settings.darkMode ? "dark" : "light");
  }, [settings, setTheme]);

  useEffect(() => {
    const loadSessionUser = async () => {
      const session = await getCurrentSessionUser();
      if (session?.role === role) {
        setDisplayName(session.fullName);
        let blockName = session.blockId ?? "Not assigned";
        if (session.blockId) {
          try {
            const room = await fetchMyRoomAssignment();
            if (room?.blockName) {
              blockName = room.blockName;
            }
          } catch {
            blockName = session.blockId;
          }
        }
        setProfileInfo({
          email: session.email || "Not available",
          registrationNumber: session.registrationNumber ?? "Not available",
          academicYear: deriveAcademicYear(session.registrationNumber),
          phone: session.phone ?? "Not available",
          roomNumber: session.roomNumber ?? "Not assigned",
          roomId: session.roomId ?? "Not assigned",
          blockId: session.blockId ?? "Not assigned",
          blockName,
          profileStatus: session.status ?? "active",
        });
      }
    };
    void loadSessionUser();
  }, [role]);

  const toggle = (key: keyof SettingsState) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="min-h-screen">
      {role === "warden" ? (
        <WardenHeader title="Settings" subtitle="Manage application preferences" />
      ) : (
        <DashboardHeader
          title="Settings"
          subtitle="Manage your account preferences"
          showSOS={false}
        />
      )}

      <div className="p-4 lg:p-6 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="font-medium text-lg">{displayName}</p>
              <p className="text-sm text-muted-foreground capitalize">{role}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="text-sm font-medium break-all">{profileInfo.email}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Registration No.</p>
                <p className="text-sm font-medium">{profileInfo.registrationNumber}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Academic Year</p>
                <p className="text-sm font-medium">{profileInfo.academicYear}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="text-sm font-medium">{profileInfo.phone}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Room Number</p>
                <p className="text-sm font-medium">{profileInfo.roomNumber}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Room ID</p>
                <p className="text-sm font-medium break-all">{profileInfo.roomId}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Block</p>
                <p className="text-sm font-medium">{profileInfo.blockName}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Block ID</p>
                <p className="text-sm font-medium break-all">{profileInfo.blockId}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Profile Status</p>
                <p className="text-sm font-medium capitalize">{profileInfo.profileStatus}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Dark Mode</p>
                <p className="text-xs text-muted-foreground">Enable a darker theme for night use.</p>
              </div>
              <Switch checked={settings.darkMode} onCheckedChange={() => toggle("darkMode")} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Email Notifications</p>
                <p className="text-xs text-muted-foreground">Receive updates for announcements and reports.</p>
              </div>
              <Switch checked={settings.emailNotifications} onCheckedChange={() => toggle("emailNotifications")} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Show Only Urgent Notifications</p>
                <p className="text-xs text-muted-foreground">Filter your dashboard to urgent items only.</p>
              </div>
              <Switch checked={settings.showOnlyUrgent} onCheckedChange={() => toggle("showOnlyUrgent")} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
