"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Plus,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Calendar,
  MapPin,
  Phone,
  ChevronRight,
  AlertCircle,
  QrCode,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fetchMyOutpasses } from "@/lib/supabase-data";
import { OutpassQR } from "@/components/outpass/OutpassQR";
import type { Outpass, OutpassStatus } from "@/lib/types";

const statusConfig: Record<OutpassStatus, { icon: React.ElementType; color: string; bgColor: string; label: string }> = {
  pending: { icon: Clock, color: "text-warning-foreground", bgColor: "bg-warning/10", label: "Pending Approval" },
  approved: { icon: CheckCircle2, color: "text-success", bgColor: "bg-success/10", label: "Approved" },
  rejected: { icon: XCircle, color: "text-destructive", bgColor: "bg-destructive/10", label: "Rejected" },
};

export default function OutpassPage() {
  const [myOutpasses, setMyOutpasses] = useState<Outpass[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrOutpass, setQrOutpass] = useState<Outpass | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const rows = await fetchMyOutpasses();
      setMyOutpasses(rows);
      setLoading(false);
    };
    void load();
  }, []);

  const stats = {
    total: myOutpasses.length,
    pending: myOutpasses.filter(o => o.status === "pending").length,
    approved: myOutpasses.filter(o => o.status === "approved").length,
  };

  return (
    <div className="min-h-screen">
      <DashboardHeader 
        title="Outpass"
        subtitle="Manage your leave requests"
      />

      <div className="p-4 lg:p-6 space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading outpass requests…</p>
        ) : null}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Total Requests</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Pending</p>
              <p className="text-2xl font-bold text-warning-foreground">{stats.pending}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Approved</p>
              <p className="text-2xl font-bold text-success">{stats.approved}</p>
            </CardContent>
          </Card>
        </div>

        {/* Action Button */}
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold">My Outpass Requests</h2>
          <Link href="/outpass/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Apply for Outpass
            </Button>
          </Link>
        </div>

        {/* Outpass List */}
        <div className="space-y-4">
          {myOutpasses.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="font-medium">No outpass requests yet</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Apply for an outpass when you need to leave the hostel
                </p>
                <Link href="/outpass/new">
                  <Button className="mt-4">Apply for Outpass</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            myOutpasses.map((outpass) => {
              const config = statusConfig[outpass.status];
              const StatusIcon = config.icon;
              
              return (
                <Card key={outpass.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <div className={`p-2.5 rounded-lg ${config.bgColor}`}>
                        <StatusIcon className={`h-5 w-5 ${config.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 flex-wrap">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-semibold">{outpass.destination}</h3>
                              <Badge variant="outline" className={`${config.bgColor} ${config.color} border-0`}>
                                {config.label}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              {outpass.purpose}
                            </p>
                          </div>
                          <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
                          <div className="flex items-center gap-2 text-sm">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-muted-foreground">Departure</p>
                              <p className="font-medium">
                                {new Date(outpass.departureDate).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                })} at {outpass.departureTime}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-muted-foreground">Return</p>
                              <p className="font-medium">
                                {new Date(outpass.returnDate).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                })} at {outpass.returnTime}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-muted-foreground">Emergency Contact</p>
                              <p className="font-medium">{outpass.emergencyContact}</p>
                            </div>
                          </div>
                          {outpass.parentPhone ? (
                            <div className="flex items-center gap-2 text-sm">
                              <Phone className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <p className="text-muted-foreground">Parent Phone</p>
                                <p className="font-medium">{outpass.parentPhone}</p>
                              </div>
                            </div>
                          ) : null}
                        </div>

                        {outpass.status === "approved" && outpass.approvedBy && (
                          <div className="mt-4 p-3 rounded-md bg-success/5 border border-success/10">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <p className="text-sm">
                                <span className="text-muted-foreground">Approved by: </span>
                                <span className="font-medium">{outpass.approvedBy}</span>
                                {outpass.approvedAt && (
                                  <span className="text-muted-foreground">
                                    {" on "}
                                    {new Date(outpass.approvedAt).toLocaleDateString('en-IN', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })}
                                  </span>
                                )}
                              </p>
                              <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs" onClick={() => setQrOutpass(outpass)}>
                                <QrCode className="h-3.5 w-3.5" /> View QR
                              </Button>
                            </div>
                          </div>
                        )}

                        {outpass.remarks && (
                          <div className="mt-4 p-3 rounded-md bg-muted/50 border">
                            <p className="text-sm">
                              <span className="text-muted-foreground">Remarks: </span>
                              <span>{outpass.remarks}</span>
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Important Note */}
        <Card className="bg-muted/30">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium">Important Guidelines</h4>
                <ul className="text-sm text-muted-foreground mt-2 space-y-1 list-disc list-inside">
                  <li>Apply for outpass at least 24 hours in advance</li>
                  <li>Carry your approved outpass (physical or digital) while leaving</li>
                  <li>Return before the specified time to avoid penalties</li>
                  <li>In case of emergency, contact the warden immediately</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* QR Code Modal */}
      <Dialog open={!!qrOutpass} onOpenChange={(o) => { if (!o) setQrOutpass(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Outpass QR Code</DialogTitle>
          </DialogHeader>
          {qrOutpass && <OutpassQR outpass={qrOutpass} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
