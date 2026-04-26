"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Clock, Save, AlertTriangle } from "lucide-react";
import { fetchSLAConfig, upsertSLAConfig, fetchAllComplaints } from "@/lib/supabase-data";
import { getSLAStatus, DEFAULT_SLA_HOURS } from "@/lib/sla";
import type { SLAConfig } from "@/lib/types";
import type { ComplaintCategory } from "@/lib/types";

const CATEGORY_LABELS: Record<string, string> = {
  water: "Water",
  electricity: "Electricity",
  food: "Food",
  cleaning: "Cleaning",
  maintenance: "Maintenance",
  security: "Security",
  laundry: "Laundry",
  other: "Other",
};

export default function AdminSLAPage() {
  const [config, setConfig] = useState<SLAConfig[]>([]);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [overdueCounts, setOverdueCounts] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [cfg, complaints] = await Promise.all([fetchSLAConfig(), fetchAllComplaints()]);
      setConfig(cfg);

      // Build a map of sla hours
      const slaMap: Record<string, number> = {};
      cfg.forEach((c) => { slaMap[c.category] = c.hours; });

      // Count overdue per category
      const counts: Record<string, number> = {};
      for (const c of complaints) {
        if (c.status === "resolved" || c.status === "rejected") continue;
        const hours = slaMap[c.category] ?? DEFAULT_SLA_HOURS[c.category as ComplaintCategory] ?? 48;
        const status = getSLAStatus(c.category as ComplaintCategory, c.createdAt, hours);
        if (status === "overdue") {
          counts[c.category] = (counts[c.category] ?? 0) + 1;
        }
      }
      setOverdueCounts(counts);
      setLoading(false);
    };
    void load();
  }, []);

  const handleSave = async (category: string) => {
    const val = edits[category];
    if (!val) return;
    const hours = Number(val);
    if (isNaN(hours) || hours <= 0) return;
    setSaving(category);
    await upsertSLAConfig(category, hours);
    setConfig((prev) =>
      prev.map((c) => (c.category === category ? { ...c, hours } : c))
    );
    setEdits((prev) => { const n = { ...prev }; delete n[category]; return n; });
    setSaving(null);
  };

  const categories = Object.keys(DEFAULT_SLA_HOURS);

  return (
    <div className="min-h-screen">
      <AdminHeader title="SLA Configuration" subtitle="Set complaint resolution deadlines per category" />
      <div className="p-4 lg:p-6 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Resolution Deadlines
            </CardTitle>
            <CardDescription>
              Configure how many hours each complaint category has before it becomes overdue.
              Changes take effect immediately for new SLA calculations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {categories.map((c) => <div key={c} className="h-12 bg-muted rounded-lg animate-pulse" />)}
              </div>
            ) : (
              <div className="space-y-3">
                {categories.map((category) => {
                  const row = config.find((c) => c.category === category);
                  const currentHours = row?.hours ?? DEFAULT_SLA_HOURS[category as ComplaintCategory] ?? 48;
                  const editVal = edits[category];
                  const isEdited = editVal !== undefined;
                  const overdue = overdueCounts[category] ?? 0;

                  return (
                    <div key={category} className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm">{CATEGORY_LABELS[category] ?? category}</p>
                          {overdue > 0 && (
                            <Badge variant="destructive" className="text-xs gap-1">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {overdue} overdue
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Current: <span className="font-medium text-foreground">{currentHours}h</span>
                          {row?.updatedAt && ` · Last updated ${row.updatedAt.toLocaleDateString()}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          className="w-20 h-8 text-sm"
                          value={editVal ?? currentHours}
                          onChange={(e) => setEdits({ ...edits, [category]: e.target.value })}
                          min={1}
                        />
                        <span className="text-sm text-muted-foreground">hours</span>
                        {isEdited && (
                          <Button
                            size="sm"
                            className="h-8 gap-1"
                            onClick={() => void handleSave(category)}
                            disabled={saving === category}
                          >
                            <Save className="h-3.5 w-3.5" />
                            {saving === category ? "Saving…" : "Save"}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
