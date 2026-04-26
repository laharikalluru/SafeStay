"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardHeader } from "@/components/dashboard-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Clock,
  User,
  MapPin,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Droplets,
  UtensilsCrossed,
  Sparkles,
  Shirt,
  Zap,
  Wrench,
  Shield,
  MoreHorizontal,
  EyeOff,
} from "lucide-react";
import { fetchComplaintById } from "@/lib/supabase-data";
import type { Complaint, ComplaintStatus } from "@/lib/types";

const statusColors: Record<ComplaintStatus, string> = {
  pending: "bg-warning/10 text-warning-foreground border-warning/20",
  "in-progress": "bg-primary/10 text-primary border-primary/20",
  resolved: "bg-success/10 text-success border-success/20",
  rejected: "bg-destructive/10 text-destructive border-destructive/20",
};

const priorityColors = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-primary/10 text-primary",
  high: "bg-warning/10 text-warning-foreground",
  urgent: "bg-destructive/10 text-destructive",
};

const categoryIcons: Record<string, React.ElementType> = {
  water: Droplets,
  food: UtensilsCrossed,
  cleaning: Sparkles,
  laundry: Shirt,
  electricity: Zap,
  maintenance: Wrench,
  security: Shield,
  other: MoreHorizontal,
};

const categoryLabels: Record<string, string> = {
  water: "Water Supply",
  food: "Food Quality",
  cleaning: "Cleaning",
  laundry: "Laundry",
  electricity: "Electricity",
  maintenance: "Maintenance",
  security: "Security",
  other: "Other",
};

export default function ComplaintDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const row = await fetchComplaintById(id);
      if (!cancelled) {
        setComplaint(row);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen">
        <DashboardHeader title="Complaint Details" subtitle="Loading…" />
        <div className="p-4 lg:p-6 text-sm text-muted-foreground">Loading complaint…</div>
      </div>
    );
  }

  if (!complaint) {
    notFound();
  }

  const Icon = categoryIcons[complaint.category] || MessageSquare;

  const timeline = [
    {
      title: "Complaint Submitted",
      description: "Your complaint was registered in the system",
      date: complaint.createdAt,
      status: "completed",
    },
    ...(complaint.status !== "pending" ? [{
      title: "Under Review",
      description: "Hostel administration is reviewing your complaint",
      date: complaint.updatedAt,
      status: "completed",
    }] : []),
    ...(complaint.status === "in-progress" ? [{
      title: "In Progress",
      description: complaint.response || "Action is being taken to resolve the issue",
      date: complaint.updatedAt,
      status: "current",
    }] : []),
    ...(complaint.status === "resolved" ? [{
      title: "Resolved",
      description: complaint.response || "Issue has been resolved",
      date: complaint.resolvedAt || complaint.updatedAt,
      status: "completed",
    }] : []),
  ];

  return (
    <div className="min-h-screen">
      <DashboardHeader 
        title="Complaint Details"
        subtitle={`ID: ${complaint.id}`}
      />

      <div className="p-4 lg:p-6">
        <div className="mb-6">
          <Link href="/complaints">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Complaints
            </Button>
          </Link>
        </div>

        <div className="max-w-3xl mx-auto space-y-6">
          {/* Main Info Card */}
          <Card>
            <CardHeader>
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-lg bg-muted">
                  <Icon className="h-6 w-6 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <CardTitle className="text-xl">{complaint.title}</CardTitle>
                      <CardDescription className="mt-1">
                        {categoryLabels[complaint.category]}
                      </CardDescription>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <Badge variant="outline" className={statusColors[complaint.status]}>
                        {complaint.status === "in-progress" ? "In Progress" : complaint.status.charAt(0).toUpperCase() + complaint.status.slice(1)}
                      </Badge>
                      <Badge variant="outline" className={priorityColors[complaint.priority]}>
                        {complaint.priority.charAt(0).toUpperCase() + complaint.priority.slice(1)} Priority
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Description */}
              <div>
                <h3 className="font-medium mb-2">Description</h3>
                <p className="text-muted-foreground">{complaint.description}</p>
              </div>

              <Separator />

              {/* Details Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Submitted
                  </p>
                  <p className="font-medium text-sm">
                    {new Date(complaint.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    Room
                  </p>
                  <p className="font-medium text-sm">{complaint.roomNumber || "Not specified"}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <User className="h-3.5 w-3.5" />
                    Submitted by
                  </p>
                  <p className="font-medium text-sm flex items-center gap-1">
                    {complaint.isAnonymous ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Anonymous
                      </>
                    ) : (
                      complaint.userName || "You"
                    )}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Last Updated
                  </p>
                  <p className="font-medium text-sm">
                    {new Date(complaint.updatedAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              {/* Response */}
              {complaint.response && (
                <>
                  <Separator />
                  <div className="p-4 rounded-lg bg-primary/5 border border-primary/10">
                    <h3 className="font-medium mb-2 flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-primary" />
                      Response from Administration
                    </h3>
                    <p className="text-muted-foreground">{complaint.response}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Timeline Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Status Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                {timeline.map((item, index) => (
                  <div key={index} className="flex gap-4 pb-6 last:pb-0">
                    <div className="flex flex-col items-center">
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                        item.status === "completed" 
                          ? "bg-success/20 text-success" 
                          : item.status === "current"
                            ? "bg-primary/20 text-primary"
                            : "bg-muted text-muted-foreground"
                      }`}>
                        {item.status === "completed" ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : item.status === "current" ? (
                          <AlertCircle className="h-4 w-4" />
                        ) : (
                          <Clock className="h-4 w-4" />
                        )}
                      </div>
                      {index < timeline.length - 1 && (
                        <div className={`w-0.5 flex-1 mt-2 ${
                          item.status === "completed" ? "bg-success/30" : "bg-border"
                        }`} />
                      )}
                    </div>
                    <div className="flex-1 pt-1">
                      <h4 className="font-medium">{item.title}</h4>
                      <p className="text-sm text-muted-foreground mt-0.5">{item.description}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(item.date).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
