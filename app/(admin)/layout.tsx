"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminSidebarNav } from "@/components/admin/AdminSidebarNav";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import { Shield } from "lucide-react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "authorized" | "denied">("loading");

  useEffect(() => {
    const verify = async () => {
      const session = await getCurrentSessionUser();
      if (!session) {
        router.replace("/");
        return;
      }
      if (session.role !== "admin") {
        router.replace("/");
        return;
      }
      setStatus("authorized");
    };
    void verify();
  }, [router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Shield className="h-6 w-6 text-primary animate-pulse" />
          </div>
          <p className="text-sm">Verifying access…</p>
        </div>
      </div>
    );
  }

  if (status === "denied") {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <AdminSidebarNav />
      <main className="lg:pl-64">{children}</main>
    </div>
  );
}
