"use client";

import { useEffect, useState } from "react";
import { SidebarNav } from "@/components/sidebar-nav";
import { getCurrentSessionUser } from "@/lib/supabase-auth";

type WardenStatus = "loading" | "pending_approval" | "inactive" | "ok";

const SignOutButton = () => (
  <button
    type="button"
    onClick={async () => {
      const { signOutCurrentUser } = await import("@/lib/supabase-auth");
      await signOutCurrentUser();
      window.location.href = "/";
    }}
    className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted transition-colors"
  >
    Sign Out
  </button>
);

export default function WardenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [wardenStatus, setWardenStatus] = useState<WardenStatus>("loading");

  useEffect(() => {
    const loadSession = async () => {
      const session = await getCurrentSessionUser();
      if (session?.role === "warden" && session.status === "pending_approval") {
        setWardenStatus("pending_approval");
      } else if (session?.role === "warden" && session.status === "inactive") {
        setWardenStatus("inactive");
      } else {
        setWardenStatus("ok");
      }
    };
    void loadSession();
  }, []);

  if (wardenStatus === "loading") {
    return <div className="min-h-screen bg-background" />;
  }

  if (wardenStatus === "pending_approval") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-4">
          <div className="flex items-center justify-center h-16 w-16 rounded-2xl bg-warning/10 mx-auto">
            <span className="text-3xl">⏳</span>
          </div>
          <h1 className="text-2xl font-semibold">Account Pending Approval</h1>
          <p className="text-muted-foreground">
            Your warden account is under review by the administrator. You will be
            notified once your account is approved and a block is assigned to you.
          </p>
          <SignOutButton />
        </div>
      </div>
    );
  }

  if (wardenStatus === "inactive") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-4">
          <div className="flex items-center justify-center h-16 w-16 rounded-2xl bg-destructive/10 mx-auto">
            <span className="text-3xl">🚫</span>
          </div>
          <h1 className="text-2xl font-semibold">Account Deactivated</h1>
          <p className="text-muted-foreground">
            Your warden account has been deactivated. Please contact the system
            administrator if you believe this is an error.
          </p>
          <SignOutButton />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SidebarNav userRole="warden" />
      <main className="lg:pl-64">
        {children}
      </main>
    </div>
  );
}
