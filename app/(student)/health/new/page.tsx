"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  ArrowLeft,
  Send,
  CheckCircle2,
  Thermometer,
  Activity,
  Brain,
  Ambulance,
  MoreHorizontal,
  AlertTriangle,
} from "lucide-react";
import { currentUser } from "@/lib/mock-data";
import type { HealthIssueType } from "@/lib/types";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import { insertHealthReport } from "@/lib/supabase-data";

const issueTypes: { value: HealthIssueType; label: string; description: string; icon: React.ElementType; color: string }[] = [
  { value: "illness", label: "Illness", description: "Fever, cold, stomach issues, etc.", icon: Thermometer, color: "bg-orange-100 text-orange-700" },
  { value: "injury", label: "Injury", description: "Physical injury or accident", icon: Activity, color: "bg-red-100 text-red-700" },
  { value: "mental-health", label: "Mental Health", description: "Stress, anxiety, or emotional support", icon: Brain, color: "bg-purple-100 text-purple-700" },
  { value: "emergency", label: "Emergency", description: "Urgent medical attention needed", icon: Ambulance, color: "bg-red-100 text-red-700" },
  { value: "other", label: "Other", description: "Any other health concern", icon: MoreHorizontal, color: "bg-gray-100 text-gray-700" },
];

function NewHealthReportForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialType = searchParams.get("type") as HealthIssueType | null;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [studentInfo, setStudentInfo] = useState({
    name: currentUser.name,
    roomNumber: currentUser.roomNumber ?? "N/A",
  });
  const [formData, setFormData] = useState({
    issueType: initialType || ("" as HealthIssueType | ""),
    symptoms: "",
    description: "",
    needsAmbulance: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setIsSubmitting(true);

    const session = await getCurrentSessionUser();
    if (!session || session.role !== "student") {
      setSubmitError("Please sign in as a student to submit a health report.");
      setIsSubmitting(false);
      return;
    }

    const room = session.roomNumber?.trim() || studentInfo.roomNumber;
    if (room === "N/A" || !room?.trim()) {
      setSubmitError("Add your room number in your profile before submitting.");
      setIsSubmitting(false);
      return;
    }

    const result = await insertHealthReport({
      userName: session.fullName,
      roomNumber: room.trim(),
      issueType: formData.issueType as HealthIssueType,
      symptoms: formData.symptoms.trim(),
      description: formData.description.trim(),
      needsAmbulance: formData.needsAmbulance,
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setSubmitError(result.message);
      return;
    }

    setIsSubmitted(true);
    setTimeout(() => {
      router.push("/health");
    }, 1500);
  };

  useEffect(() => {
    const loadSessionUser = async () => {
      const session = await getCurrentSessionUser();
      if (session?.role === "student") {
        setStudentInfo({
          name: session.fullName,
          roomNumber: session.roomNumber ?? "N/A",
        });
      }
    };
    void loadSessionUser();
  }, []);

  if (isSubmitted) {
    return (
      <div className="p-4 lg:p-6 flex items-center justify-center min-h-[60vh]">
        <Card className="w-full max-w-md text-center">
          <CardContent className="pt-8 pb-8">
            <div className="h-16 w-16 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="h-8 w-8 text-success" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Health Report Submitted!</h2>
            <p className="text-muted-foreground">
              {formData.needsAmbulance 
                ? "Emergency services have been notified. Help is on the way."
                : "The hostel medical team has been notified and will contact you shortly."}
            </p>
            <div className="mt-6">
              <Link href="/health">
                <Button>Back to Health Reports</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-6">
        <Link href="/health">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Health Reports
          </Button>
        </Link>
      </div>

      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Report Health Issue</CardTitle>
            <CardDescription>
              {"Let us know about your health concern. The medical team will assist you."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {submitError ? (
                <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2">
                  {submitError}
                </p>
              ) : null}

              {/* Student Info */}
              <div className="p-4 rounded-lg bg-muted/50 border">
                <h3 className="font-medium mb-3">Your Information</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Name</p>
                    <p className="font-medium">{studentInfo.name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Room Number</p>
                    <p className="font-medium">{studentInfo.roomNumber}</p>
                  </div>
                </div>
              </div>

              {/* Issue Type Selection */}
              <div className="space-y-3">
                <Label>Type of Health Issue *</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {issueTypes.map((type) => {
                    const isSelected = formData.issueType === type.value;
                    return (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() => setFormData({ ...formData, issueType: type.value })}
                        className={`flex items-start gap-3 p-4 rounded-lg border-2 text-left transition-all ${
                          isSelected
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50 hover:bg-muted/50"
                        }`}
                      >
                        <div className={`p-2 rounded-lg ${type.color}`}>
                          <type.icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className={`font-medium ${isSelected ? "text-primary" : "text-foreground"}`}>
                            {type.label}
                          </p>
                          <p className="text-sm text-muted-foreground">{type.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Symptoms */}
              <div className="space-y-2">
                <Label htmlFor="symptoms">Symptoms *</Label>
                <Input
                  id="symptoms"
                  placeholder="List your symptoms (e.g., fever, headache, nausea)"
                  value={formData.symptoms}
                  onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                  required
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Detailed Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Describe your health issue in detail. Include when it started, severity, and any medications you've taken."
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>

              {/* Ambulance Option */}
              <div className={`flex items-center justify-between p-4 rounded-lg border ${
                formData.needsAmbulance ? "bg-destructive/5 border-destructive/20" : "bg-muted/30"
              }`}>
                <div className="flex items-start gap-3">
                  <Ambulance className={`h-5 w-5 mt-0.5 ${formData.needsAmbulance ? "text-destructive" : "text-muted-foreground"}`} />
                  <div>
                    <Label htmlFor="ambulance" className="font-medium cursor-pointer">
                      Request Ambulance
                    </Label>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      Check this for medical emergencies requiring immediate transportation
                    </p>
                  </div>
                </div>
                <Switch
                  id="ambulance"
                  checked={formData.needsAmbulance}
                  onCheckedChange={(checked) => setFormData({ ...formData, needsAmbulance: checked })}
                />
              </div>

              {/* Emergency Warning */}
              {(formData.issueType === "emergency" || formData.needsAmbulance) && (
                <div className="flex items-start gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                  <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-destructive">Emergency Alert</p>
                    <p className="text-sm text-destructive/80">
                      If this is a life-threatening emergency, please also use the SOS button or call emergency services immediately.
                    </p>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex gap-3 pt-4">
                <Link href="/health" className="flex-1">
                  <Button type="button" variant="outline" className="w-full">
                    Cancel
                  </Button>
                </Link>
                <Button 
                  type="submit" 
                  className="flex-1"
                  variant={formData.needsAmbulance ? "destructive" : "default"}
                  disabled={!formData.issueType || !formData.symptoms || !formData.description || isSubmitting}
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Submitting...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Send className="h-4 w-4" />
                      {formData.needsAmbulance ? "Request Emergency Help" : "Submit Report"}
                    </span>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function NewHealthReportPage() {
  return (
    <div className="min-h-screen">
      <DashboardHeader 
        title="Report Health Issue"
        subtitle="Get medical assistance"
      />
      <Suspense fallback={<div className="p-4 lg:p-6">Loading...</div>}>
        <NewHealthReportForm />
      </Suspense>
    </div>
  );
}
