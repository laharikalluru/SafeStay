"use client";

import { useState } from "react";
import { WardenHeader } from "@/components/warden-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { QrCode, Search, CheckCircle2, XCircle, Clock, AlertTriangle } from "lucide-react";
import { fetchAllOutpasses } from "@/lib/supabase-data";
import type { Outpass } from "@/lib/types";

function getOutpassStatus(outpass: Outpass): { label: string; color: string; icon: React.ElementType } {
  if (outpass.status !== "approved") {
    return { label: "Not Approved", color: "bg-destructive/10 text-destructive border-destructive/20", icon: XCircle };
  }
  const now = new Date();
  const returnDate = new Date(outpass.returnDate);
  if (returnDate < now) {
    return { label: "Expired", color: "bg-destructive/10 text-destructive border-destructive/20", icon: AlertTriangle };
  }
  const departureDate = new Date(outpass.departureDate);
  if (departureDate > now) {
    return { label: "Not Yet Active", color: "bg-yellow-500/10 text-yellow-700 border-yellow-300", icon: Clock };
  }
  return { label: "Valid ✓", color: "bg-green-500/10 text-green-600 border-green-200", icon: CheckCircle2 };
}

export default function OutpassVerifyPage() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<Outpass | null | "not-found">(null);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setResult(null);

    const all = await fetchAllOutpasses();
    const q = query.trim().toLowerCase();
    // Match by outpass ID only.
    const found = all.find(
      (o) =>
        o.id.toLowerCase().startsWith(q) ||
        o.id.slice(0, 8).toUpperCase() === query.trim().toUpperCase()
    );

    setResult(found ?? "not-found");
    setLoading(false);
  };

  return (
    <div className="min-h-screen">
      <WardenHeader title="Outpass Verification" subtitle="Verify student outpass at gate" />
      <div className="p-4 lg:p-6 max-w-lg mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <QrCode className="h-5 w-5 text-primary" />
              Search Outpass
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleSearch(e)} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="verify-query"
                  className="pl-8"
                  placeholder="Enter outpass ID..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={loading}>
                {loading ? "Searching…" : "Verify"}
              </Button>
            </form>
            <p className="text-xs text-muted-foreground mt-2">
              Scan QR code to get the outpass ID, then verify.
            </p>
          </CardContent>
        </Card>

        {result === "not-found" && (
          <Card className="border-destructive/20">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 rounded-full bg-destructive/10">
                <XCircle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <p className="font-semibold text-destructive">Not Found</p>
                <p className="text-sm text-muted-foreground">No outpass matches that ID.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {result && result !== "not-found" && (() => {
          const status = getOutpassStatus(result);
          const StatusIcon = status.icon;
          return (
            <Card>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-full ${status.color.split(" ")[0]}`}>
                    <StatusIcon className={`h-6 w-6 ${status.color.split(" ")[1]}`} />
                  </div>
                  <div>
                    <Badge variant="outline" className={status.color}>{status.label}</Badge>
                    <p className="text-xs text-muted-foreground mt-0.5">ID: {result.id.slice(0, 8).toUpperCase()}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-muted-foreground">Student</p><p className="font-medium">{result.userName}</p></div>
                  <div><p className="text-muted-foreground">Room</p><p className="font-medium">{result.roomNumber}</p></div>
                  <div><p className="text-muted-foreground">Destination</p><p className="font-medium">{result.destination}</p></div>
                  <div><p className="text-muted-foreground">Purpose</p><p className="font-medium">{result.purpose}</p></div>
                  <div>
                    <p className="text-muted-foreground">Departure</p>
                    <p className="font-medium">{result.departureDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Return By</p>
                    <p className="font-medium">{result.returnDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
                  </div>
                  {result.approvedBy && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Approved By</p>
                      <p className="font-medium">{result.approvedBy}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })()}
      </div>
    </div>
  );
}
