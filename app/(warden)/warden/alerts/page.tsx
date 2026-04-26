"use client";

import { useCallback, useEffect, useState } from "react";
import { WardenHeader } from "@/components/warden-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertTriangle,
  Flame,
  Shield,
  Siren,
  Send,
  Clock,
  CheckCircle2,
  MapPin,
  User,
  Users,
} from "lucide-react";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import {
  fetchAcknowledgementCountsForBroadcasts,
  fetchAllEmergencyAlerts,
  fetchStudentProfileCount,
  insertWardenEmergencyBroadcast,
  updateStudentEmergencyAlert,
} from "@/lib/supabase-data";
import type { EmergencyAlert, EmergencyAlertType } from "@/lib/types";

const broadcastTypes: {
  type: Exclude<EmergencyAlertType, "sos">;
  title: string;
  description: string;
  icon: typeof Flame;
  color: string;
  iconBg: string;
  iconColor: string;
}[] = [
  {
    type: "fire",
    title: "Fire Alert",
    description: "Trigger fire evacuation alert",
    icon: Flame,
    color: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
    iconBg: "bg-destructive/10",
    iconColor: "text-destructive",
  },
  {
    type: "security",
    title: "Security Alert",
    description: "Send security threat notification",
    icon: Shield,
    color: "bg-warning text-warning-foreground hover:bg-warning/90",
    iconBg: "bg-warning/10",
    iconColor: "text-warning-foreground",
  },
  {
    type: "medical",
    title: "Medical Emergency",
    description: "Alert for medical emergencies",
    icon: Siren,
    color: "bg-primary text-primary-foreground hover:bg-primary/90",
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
  },
  {
    type: "general",
    title: "General Alert",
    description: "Send general emergency notification",
    icon: AlertTriangle,
    color: "bg-secondary text-secondary-foreground hover:bg-secondary/90",
    iconBg: "bg-secondary",
    iconColor: "text-secondary-foreground",
  },
];

const typeDisplay: Record<
  EmergencyAlertType,
  { title: string; icon: typeof Flame; iconBg: string; iconColor: string }
> = {
  sos: {
    title: "SOS",
    icon: AlertTriangle,
    iconBg: "bg-destructive/10",
    iconColor: "text-destructive",
  },
  fire: {
    title: "Fire Alert",
    icon: Flame,
    iconBg: "bg-destructive/10",
    iconColor: "text-destructive",
  },
  security: {
    title: "Security Alert",
    icon: Shield,
    iconBg: "bg-warning/10",
    iconColor: "text-warning-foreground",
  },
  medical: {
    title: "Medical Emergency",
    icon: Siren,
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
  },
  general: {
    title: "General Alert",
    icon: AlertTriangle,
    iconBg: "bg-secondary",
    iconColor: "text-secondary-foreground",
  },
};

function getTypeConfig(type: EmergencyAlertType) {
  return typeDisplay[type] ?? typeDisplay.general;
}

export default function WardenAlertsPage() {
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<(typeof broadcastTypes)[0] | null>(null);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [broadcastError, setBroadcastError] = useState("");
  const [actionError, setActionError] = useState("");
  const [ackCounts, setAckCounts] = useState<Record<string, number>>({});
  const [totalStudents, setTotalStudents] = useState(0);

  const reload = useCallback(async () => {
    const rows = await fetchAllEmergencyAlerts();
    setAlerts(rows);
    const broadcastIds = rows.filter((r) => r.source === "warden").map((r) => r.id);
    const [counts, total] = await Promise.all([
      fetchAcknowledgementCountsForBroadcasts(broadcastIds),
      fetchStudentProfileCount(),
    ]);
    setAckCounts(counts);
    setTotalStudents(total);
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await reload();
      setLoading(false);
    };
    void load();
  }, [reload]);

  const openStudentAlerts = alerts.filter(
    (a) => a.source === "student" && ["active", "responding"].includes(a.status)
  );

  const recentAlerts = alerts.filter(
    (a) =>
      a.source === "warden" ||
      (a.source === "student" && !["active", "responding"].includes(a.status))
  );

  const handleSendAlert = async () => {
    if (!selectedType || !message.trim()) return;

    setBroadcastError("");
    setIsSending(true);

    const session = await getCurrentSessionUser();
    if (!session || session.role !== "warden") {
      setBroadcastError("You must be signed in as a warden.");
      setIsSending(false);
      return;
    }

    const result = await insertWardenEmergencyBroadcast({
      alertType: selectedType.type,
      message,
      createdByName: session.fullName,
    });

    setIsSending(false);

    if (!result.ok) {
      setBroadcastError(result.message);
      return;
    }

    setShowConfirm(false);
    setSelectedType(null);
    setMessage("");
    await reload();
  };

  const handleStudentAction = async (
    id: string,
    status: "responding" | "resolved"
  ) => {
    setActionError("");
    const session = await getCurrentSessionUser();
    if (!session || session.role !== "warden") {
      setActionError("Session expired. Sign in again.");
      return;
    }

    const result = await updateStudentEmergencyAlert(id, {
      status,
      wardenName: session.fullName,
    });

    if (!result.ok) {
      setActionError(result.message);
      return;
    }

    await reload();
  };

  return (
    <div className="min-h-screen">
      <WardenHeader
        title="Emergency Alerts"
        subtitle="Student SOS requests and broadcasts to all students"
      />

      <div className="p-4 lg:p-6 space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading alerts…</p>
        ) : null}

        {actionError ? (
          <p className="text-sm text-destructive rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2">
            {actionError}
          </p>
        ) : null}

        {/* Open student emergencies */}
        <Card className="border-destructive/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Open student emergencies
            </CardTitle>
            <CardDescription>
              SOS and emergency requests from students — acknowledge and resolve when handled.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {openStudentAlerts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-50 text-success" />
                <p>No open student emergency requests.</p>
              </div>
            ) : (
              openStudentAlerts.map((alert) => {
                const config = getTypeConfig(alert.type);
                return (
                  <div
                    key={alert.id}
                    className="flex flex-col sm:flex-row sm:items-start gap-4 p-4 rounded-lg border bg-card"
                  >
                    <div className={`p-3 rounded-xl ${config.iconBg}`}>
                      <config.icon className={`h-5 w-5 ${config.iconColor}`} />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="destructive">Student</Badge>
                        <Badge variant="outline">{config.title}</Badge>
                        <Badge variant="outline">
                          {alert.status === "active" ? "New" : "Responding"}
                        </Badge>
                      </div>
                      <p className="font-medium">
                        {alert.userName ?? "Student"}
                        {alert.roomNumber ? ` · Room ${alert.roomNumber}` : ""}
                      </p>
                      <p className="text-sm text-muted-foreground">{alert.message}</p>
                      {alert.location ? (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {alert.location}
                        </p>
                      ) : null}
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {alert.createdAt.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      {alert.status === "active" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleStudentAction(alert.id, "responding")}
                        >
                          Mark responding
                        </Button>
                      ) : null}
                      {alert.status === "responding" || alert.status === "active" ? (
                        <Button
                          size="sm"
                          onClick={() => void handleStudentAction(alert.id, "resolved")}
                        >
                          Mark resolved
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Broadcast */}
        <Card>
          <CardHeader>
            <CardTitle>Send emergency broadcast</CardTitle>
            <CardDescription>
              Log a mass alert for all students. They can acknowledge on their dashboard; counts appear below.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {broadcastError ? (
              <p className="text-sm text-destructive mb-4">{broadcastError}</p>
            ) : null}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {broadcastTypes.map((alertType) => (
                <Button
                  key={alertType.type}
                  variant="outline"
                  className={`h-auto py-6 flex flex-col gap-3 ${
                    selectedType?.type === alertType.type
                      ? "ring-2 ring-primary border-primary"
                      : ""
                  }`}
                  onClick={() => setSelectedType(alertType)}
                >
                  <div className={`p-3 rounded-xl ${alertType.iconBg}`}>
                    <alertType.icon className={`h-6 w-6 ${alertType.iconColor}`} />
                  </div>
                  <div className="text-center">
                    <p className="font-semibold">{alertType.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {alertType.description}
                    </p>
                  </div>
                </Button>
              ))}
            </div>

            {selectedType && (
              <div className="mt-6 space-y-4">
                <div className="p-4 rounded-lg bg-destructive/5 border border-destructive/20">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                    <p className="text-sm font-medium">
                      You are about to send a {selectedType.title.toLowerCase()} to all students
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">Alert message</Label>
                  <Textarea
                    id="message"
                    placeholder="Enter the alert message..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={4}
                  />
                </div>
                <div className="flex gap-4">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setSelectedType(null);
                      setMessage("");
                      setBroadcastError("");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    className={selectedType.color}
                    onClick={() => setShowConfirm(true)}
                    disabled={!message.trim()}
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Send broadcast
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>
              Resolved student requests and warden broadcasts. For each broadcast, the count is students who tapped
              “I’ve read this” on their dashboard; the denominator is all student profiles if you have run
              supabase/profiles_warden_read_all.sql.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentAlerts.map((alert) => {
                const config = getTypeConfig(alert.type);
                return (
                  <div
                    key={alert.id}
                    className="flex items-start gap-4 p-4 rounded-lg border bg-card"
                  >
                    <div className={`p-3 rounded-xl ${config.iconBg}`}>
                      <config.icon className={`h-5 w-5 ${config.iconColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold">{config.title}</h4>
                        <Badge variant="outline" className={config.iconBg}>
                          {alert.source === "warden" ? "Broadcast" : "Student"}
                        </Badge>
                        {alert.status === "sent" ? (
                          <Badge variant="secondary">Sent</Badge>
                        ) : null}
                        {alert.status === "resolved" ? (
                          <Badge variant="outline" className="bg-success/10 text-success">
                            Resolved
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{alert.message}</p>
                      {alert.source === "student" && alert.userName ? (
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {alert.userName}
                          {alert.roomNumber ? ` · Room ${alert.roomNumber}` : ""}
                        </p>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {alert.createdAt.toLocaleString()}
                        </span>
                        <span>By {alert.createdByName}</span>
                        {alert.respondedBy && alert.status === "resolved" ? (
                          <span>Closed by {alert.respondedBy}</span>
                        ) : null}
                        {alert.source === "warden" ? (
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {totalStudents > 0
                              ? `${ackCounts[alert.id] ?? 0} / ${totalStudents} acknowledged`
                              : `${ackCounts[alert.id] ?? 0} acknowledged`}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}

              {!loading && recentAlerts.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No history yet</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Confirm emergency broadcast
            </DialogTitle>
            <DialogDescription>
              This records an official emergency message for all students. Ensure the text is accurate
              and follows your hostel protocol.
            </DialogDescription>
          </DialogHeader>
          <div className="p-4 rounded-lg bg-muted">
            <p className="font-medium">{selectedType?.title}</p>
            <p className="text-sm text-muted-foreground mt-1">{message}</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirm(false)}>
              Cancel
            </Button>
            <Button
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => void handleSendAlert()}
              disabled={isSending}
            >
              {isSending ? "Sending…" : "Confirm & send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
