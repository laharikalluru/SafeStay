"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Plus,
  Heart,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Thermometer,
  Activity,
  Brain,
  Ambulance,
  MoreHorizontal,
  Phone,
} from "lucide-react";
import { fetchMyHealthReports } from "@/lib/supabase-data";
import type { HealthIssueType, HealthReport } from "@/lib/types";

const issueTypeConfig: Record<HealthIssueType, { icon: React.ElementType; label: string; color: string; bgColor: string }> = {
  illness: { icon: Thermometer, label: "Illness", color: "text-orange-600", bgColor: "bg-orange-100" },
  injury: { icon: Activity, label: "Injury", color: "text-red-600", bgColor: "bg-red-100" },
  "mental-health": { icon: Brain, label: "Mental Health", color: "text-purple-600", bgColor: "bg-purple-100" },
  emergency: { icon: Ambulance, label: "Emergency", color: "text-red-600", bgColor: "bg-red-100" },
  other: { icon: MoreHorizontal, label: "Other", color: "text-gray-600", bgColor: "bg-gray-100" },
};

const statusColors = {
  reported: "bg-warning/10 text-warning-foreground border-warning/20",
  acknowledged: "bg-primary/10 text-primary border-primary/20",
  resolved: "bg-success/10 text-success border-success/20",
};

export default function HealthPage() {
  const [myReports, setMyReports] = useState<HealthReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const rows = await fetchMyHealthReports();
      setMyReports(rows);
      setLoading(false);
    };
    void load();
  }, []);

  return (
    <div className="min-h-screen">
      <DashboardHeader 
        title="Health Reports"
        subtitle="Report and track health issues"
      />

      <div className="p-4 lg:p-6 space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading health reports…</p>
        ) : null}

        {/* Emergency Contact */}
        <Card className="bg-destructive/5 border-destructive/20">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-destructive">Medical Emergency?</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    For immediate medical assistance, use the SOS button or call the hostel medical officer.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="border-destructive/30 text-destructive hover:bg-destructive/10">
                  <Phone className="h-4 w-4 mr-2" />
                  Call Doctor
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Report Options */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Report Health Issue</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {Object.entries(issueTypeConfig).map(([key, config]) => {
              const Icon = config.icon;
              return (
                <Link key={key} href={`/health/new?type=${key}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer group h-full">
                    <CardContent className="p-4 flex flex-col items-center text-center gap-3">
                      <div className={`p-3 rounded-xl ${config.bgColor} ${config.color} group-hover:scale-110 transition-transform`}>
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="font-medium text-sm">{config.label}</span>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Action Button */}
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold">My Health Reports</h2>
          <Link href="/health/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Report
            </Button>
          </Link>
        </div>

        {/* Reports List */}
        <Card>
          <CardContent className="p-0">
            {myReports.length === 0 ? (
              <div className="text-center py-12">
                <Heart className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="font-medium">No health reports</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {"We hope you're doing well! Report any health issues here."}
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {myReports.map((report) => {
                  const config = issueTypeConfig[report.issueType];
                  const Icon = config.icon;
                  
                  return (
                    <div key={report.id} className="p-5">
                      <div className="flex items-start gap-4">
                        <div className={`p-2.5 rounded-lg ${config.bgColor}`}>
                          <Icon className={`h-5 w-5 ${config.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4 flex-wrap">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge variant="outline">{config.label}</Badge>
                                <Badge variant="outline" className={statusColors[report.status]}>
                                  {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                                </Badge>
                                {report.needsAmbulance && (
                                  <Badge variant="destructive" className="text-xs">Ambulance Requested</Badge>
                                )}
                              </div>
                              <p className="text-sm font-medium mt-2">Symptoms: {report.symptoms}</p>
                              <p className="text-sm text-muted-foreground mt-1">{report.description}</p>
                            </div>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(report.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                          
                          {report.notes && (
                            <div className="mt-4 p-3 rounded-md bg-primary/5 border border-primary/10">
                              <p className="text-sm">
                                <span className="font-medium">Doctor{"'"}s Notes: </span>
                                <span className="text-muted-foreground">{report.notes}</span>
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Health Tips */}
        <Card className="bg-muted/30">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Heart className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium">Health Tips</h4>
                <ul className="text-sm text-muted-foreground mt-2 space-y-1 list-disc list-inside">
                  <li>Stay hydrated and drink at least 8 glasses of water daily</li>
                  <li>Maintain regular sleep schedule of 7-8 hours</li>
                  <li>Report any health issues early for better treatment</li>
                  <li>{"Don't hesitate to seek mental health support if needed"}</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
