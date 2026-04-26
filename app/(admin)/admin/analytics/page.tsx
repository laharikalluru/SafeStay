"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, BarChart3, TrendingUp, PieChart } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { fetchAllComplaints, fetchAllOutpasses, fetchAllFeedback } from "@/lib/supabase-data";
import type { Complaint, Outpass, Feedback } from "@/lib/types";
import { subDays, format, isAfter } from "date-fns";

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

function toCsv(data: Record<string, unknown>[]): string {
  if (data.length === 0) return "";
  const keys = Object.keys(data[0]);
  const rows = data.map((row) => keys.map((k) => JSON.stringify(row[k] ?? "")).join(","));
  return [keys.join(","), ...rows].join("\n");
}

function downloadCsv(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminAnalyticsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [outpasses, setOutpasses] = useState<Outpass[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [c, o, f] = await Promise.all([fetchAllComplaints(), fetchAllOutpasses(), fetchAllFeedback()]);
      setComplaints(c);
      setOutpasses(o);
      setFeedback(f);
      setLoading(false);
    };
    void load();
  }, []);

  const since30 = subDays(new Date(), 30);

  // 1. Complaints by category (last 30 days)
  const complaintsLast30 = complaints.filter((c) => isAfter(c.createdAt, since30));
  const categoryCount: Record<string, number> = {};
  complaintsLast30.forEach((c) => {
    categoryCount[c.category] = (categoryCount[c.category] ?? 0) + 1;
  });
  const barData = Object.entries(categoryCount).map(([name, count]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), count }));

  // 2. Outpasses over time (last 30 days, grouped by day)
  const outpassLast30 = outpasses.filter((o) => isAfter(o.createdAt, since30));
  const dayCount: Record<string, number> = {};
  outpassLast30.forEach((o) => {
    const day = format(o.createdAt, "MMM dd");
    dayCount[day] = (dayCount[day] ?? 0) + 1;
  });
  const lineData = Object.entries(dayCount)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, count]) => ({ day, count }));

  // 3. Complaint resolution pie
  const resolved = complaints.filter((c) => c.status === "resolved").length;
  const pending = complaints.filter((c) => c.status === "pending" || c.status === "in-progress").length;
  const rejected = complaints.filter((c) => c.status === "rejected").length;
  const pieData = [
    { name: "Resolved", value: resolved },
    { name: "Pending/In-Progress", value: pending },
    { name: "Rejected", value: rejected },
  ].filter((d) => d.value > 0);

  const handleExportComplaints = () => {
    const rows = complaints.map((c) => ({
      id: c.id,
      title: c.title,
      category: c.category,
      status: c.status,
      priority: c.priority,
      anonymous: c.isAnonymous,
      created_at: c.createdAt.toISOString(),
    }));
    downloadCsv(toCsv(rows), "complaints.csv");
  };

  const handleExportOutpasses = () => {
    const rows = outpasses.map((o) => ({
      id: o.id,
      student: o.userName,
      destination: o.destination,
      status: o.status,
      departure: o.departureDate.toISOString(),
      return: o.returnDate.toISOString(),
    }));
    downloadCsv(toCsv(rows), "outpasses.csv");
  };

  const handleExportFeedback = () => {
    const rows = feedback.map((f) => ({
      id: f.id,
      category: f.category,
      rating: f.rating,
      comment: f.comment,
      anonymous: f.isAnonymous,
      created_at: f.createdAt.toISOString(),
    }));
    downloadCsv(toCsv(rows), "feedback.csv");
  };

  return (
    <div className="min-h-screen">
      <AdminHeader title="Analytics" subtitle="Data insights and export" />
      <div className="p-4 lg:p-6 space-y-6">
        {/* Export Buttons */}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={handleExportComplaints}>
            <Download className="h-3.5 w-3.5" /> Export Complaints
          </Button>
          <Button variant="outline" size="sm" className="gap-2" onClick={handleExportOutpasses}>
            <Download className="h-3.5 w-3.5" /> Export Outpasses
          </Button>
          <Button variant="outline" size="sm" className="gap-2" onClick={handleExportFeedback}>
            <Download className="h-3.5 w-3.5" /> Export Feedback
          </Button>
        </div>

        {loading ? (
          <div className="grid lg:grid-cols-2 gap-6">
            {[1, 2, 3].map((i) => <div key={i} className="h-64 bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : (
          <>
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Bar Chart - Complaints by Category */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    Complaints by Category
                  </CardTitle>
                  <CardDescription>Last 30 days · {complaintsLast30.length} complaints</CardDescription>
                </CardHeader>
                <CardContent>
                  {barData.length === 0 ? (
                    <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={barData} margin={{ top: 4, right: 8, left: -20, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* Pie Chart - Resolution Rate */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <PieChart className="h-4 w-4 text-primary" />
                    Complaint Resolution Rate
                  </CardTitle>
                  <CardDescription>All time · {complaints.length} total</CardDescription>
                </CardHeader>
                <CardContent>
                  {pieData.length === 0 ? (
                    <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <RechartsPieChart>
                        <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                          {pieData.map((_, index) => (
                            <Cell key={index} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Legend />
                        <Tooltip />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Line Chart - Outpass requests */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Outpass Requests Over Time
                </CardTitle>
                <CardDescription>Last 30 days · {outpassLast30.length} outpasses</CardDescription>
              </CardHeader>
              <CardContent>
                {lineData.length === 0 ? (
                  <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data</div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={lineData} margin={{ top: 4, right: 8, left: -20, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Quick Stats Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Total Complaints", value: complaints.length, color: "text-foreground" },
                { label: "Resolution Rate", value: complaints.length > 0 ? `${Math.round((resolved / complaints.length) * 100)}%` : "—", color: "text-green-600" },
                { label: "Total Outpasses", value: outpasses.length, color: "text-foreground" },
                { label: "Avg Feedback Rating", value: feedback.length > 0 ? (feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length).toFixed(1) : "—", color: "text-yellow-600" },
              ].map((s) => (
                <Card key={s.label}>
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                    <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
