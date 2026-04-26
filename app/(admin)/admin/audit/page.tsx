"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ClipboardList, Search } from "lucide-react";
import { fetchAuditLogs } from "@/lib/supabase-data";
import type { AuditLog } from "@/lib/types";

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filtered, setFiltered] = useState<AuditLog[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const data = await fetchAuditLogs(200);
      setLogs(data);
      setFiltered(data);
      setLoading(false);
    };
    void load();
  }, []);

  useEffect(() => {
    if (!search.trim()) { setFiltered(logs); return; }
    const q = search.toLowerCase();
    setFiltered(logs.filter((l) =>
      l.action.toLowerCase().includes(q) ||
      (l.actorName ?? "").toLowerCase().includes(q) ||
      (l.tableName ?? "").toLowerCase().includes(q)
    ));
  }, [search, logs]);

  const actionColor = (action: string): string => {
    if (action.toLowerCase().includes("deactivat")) return "bg-destructive/10 text-destructive border-destructive/20";
    if (action.toLowerCase().includes("activat")) return "bg-green-500/10 text-green-600 border-green-200";
    if (action.toLowerCase().includes("approved")) return "bg-green-500/10 text-green-600 border-green-200";
    if (action.toLowerCase().includes("rejected")) return "bg-destructive/10 text-destructive border-destructive/20";
    return "bg-primary/10 text-primary border-primary/20";
  };

  return (
    <div className="min-h-screen">
      <AdminHeader title="Audit Log" subtitle="Full system action history" />
      <div className="p-4 lg:p-6 space-y-4">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Search by action, actor, or table..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-primary" />
              {filtered.length} Log{filtered.length !== 1 ? "s" : ""}
            </CardTitle>
            <CardDescription>Showing last 200 actions</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="space-y-2 p-4">
                {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-12 bg-muted rounded-lg animate-pulse" />)}
              </div>
            ) : filtered.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground text-sm">No audit logs found</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Action</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden md:table-cell">Actor</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden sm:table-cell">Table</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden lg:table-cell">Record ID</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((log) => (
                      <tr key={log.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={`text-xs ${actionColor(log.action)}`}>
                            {log.action}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                          {log.actorName ?? "System"}
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell">
                          {log.tableName ? (
                            <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{log.tableName}</code>
                          ) : "—"}
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          {log.recordId ? (
                            <code className="text-xs text-muted-foreground">{log.recordId.slice(0, 8)}…</code>
                          ) : "—"}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {log.createdAt.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
