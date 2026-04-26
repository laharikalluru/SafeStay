"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  Send,
  CheckCircle2,
  Calendar,
  Clock,
  MapPin,
  Phone,
  AlertCircle,
} from "lucide-react";
import { currentUser } from "@/lib/mock-data";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import { insertOutpass } from "@/lib/supabase-data";

export default function NewOutpassPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [studentInfo, setStudentInfo] = useState({
    name: currentUser.name,
    roomNumber: currentUser.roomNumber ?? "N/A",
    registrationNumber: "AP23110011633",
    phone: currentUser.phone ?? "N/A",
  });
  const [formData, setFormData] = useState({
    destination: "",
    purpose: "",
    departureDate: "",
    departureTime: "",
    returnDate: "",
    returnTime: "",
    emergencyContact: "",
    parentPhone: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setIsSubmitting(true);

    const session = await getCurrentSessionUser();
    if (!session || session.role !== "student") {
      setSubmitError("Please sign in as a student to apply for an outpass.");
      setIsSubmitting(false);
      return;
    }

    const room = session.roomNumber?.trim() || studentInfo.roomNumber;
    if (room === "N/A" || !room) {
      setSubmitError("Add your room number in your profile (register / settings) before applying.");
      setIsSubmitting(false);
      return;
    }

    const result = await insertOutpass({
      userName: session.fullName,
      roomNumber: room,
      destination: formData.destination.trim(),
      purpose: formData.purpose.trim(),
      departureDate: formData.departureDate,
      departureTime: formData.departureTime,
      returnDate: formData.returnDate,
      returnTime: formData.returnTime,
      emergencyContact: formData.emergencyContact.trim(),
      parentPhone: formData.parentPhone.trim(),
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setSubmitError(result.message);
      return;
    }

    setIsSubmitted(true);
    setTimeout(() => {
      router.push("/outpass");
    }, 1200);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  useEffect(() => {
    const loadSessionUser = async () => {
      const session = await getCurrentSessionUser();
      if (session?.role === "student") {
        setStudentInfo({
          name: session.fullName,
          roomNumber: session.roomNumber ?? "N/A",
          registrationNumber: session.registrationNumber ?? "Not set",
          phone: session.phone ?? "Not set",
        });
      }
    };
    void loadSessionUser();
  }, []);

  // Get minimum date (today)
  const today = new Date().toISOString().split('T')[0];

  if (isSubmitted) {
    return (
      <div className="min-h-screen">
        <DashboardHeader 
          title="Apply for Outpass"
          subtitle="Submit your leave request"
        />
        <div className="p-4 lg:p-6 flex items-center justify-center min-h-[60vh]">
          <Card className="w-full max-w-md text-center">
            <CardContent className="pt-8 pb-8">
              <div className="h-16 w-16 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="h-8 w-8 text-success" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Outpass Request Submitted!</h2>
              <p className="text-muted-foreground">
                Your outpass request has been submitted for approval. You will be notified once it is reviewed.
              </p>
              <div className="mt-6 space-x-3">
                <Link href="/outpass">
                  <Button>View Outpass Requests</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <DashboardHeader 
        title="Apply for Outpass"
        subtitle="Submit your leave request"
      />

      <div className="p-4 lg:p-6">
        <div className="mb-6">
          <Link href="/outpass">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Outpass
            </Button>
          </Link>
        </div>

        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Outpass Application</CardTitle>
              <CardDescription>
                Fill in the details below to request permission to leave the hostel.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Student Info (Read Only) */}
                <div className="p-4 rounded-lg bg-muted/50 border">
                  <h3 className="font-medium mb-3">Student Information</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Name</p>
                      <p className="font-medium">{studentInfo.name}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Room Number</p>
                      <p className="font-medium">{studentInfo.roomNumber}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Registration No.</p>
                      <p className="font-medium">{studentInfo.registrationNumber}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Phone</p>
                      <p className="font-medium">{studentInfo.phone}</p>
                    </div>
                  </div>
                </div>

                {/* Destination */}
                <div className="space-y-2">
                  <Label htmlFor="destination" className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Destination *
                  </Label>
                  <Input
                    id="destination"
                    name="destination"
                    placeholder="Where are you going? (e.g., Home - Hyderabad)"
                    value={formData.destination}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* Purpose */}
                <div className="space-y-2">
                  <Label htmlFor="purpose">Purpose of Leave *</Label>
                  <Textarea
                    id="purpose"
                    name="purpose"
                    placeholder="Explain the reason for your leave request"
                    rows={3}
                    value={formData.purpose}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* Departure Date & Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="departureDate" className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Departure Date *
                    </Label>
                    <Input
                      id="departureDate"
                      name="departureDate"
                      type="date"
                      min={today}
                      value={formData.departureDate}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="departureTime" className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Departure Time *
                    </Label>
                    <Input
                      id="departureTime"
                      name="departureTime"
                      type="time"
                      value={formData.departureTime}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                {/* Return Date & Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="returnDate" className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Return Date *
                    </Label>
                    <Input
                      id="returnDate"
                      name="returnDate"
                      type="date"
                      min={formData.departureDate || today}
                      value={formData.returnDate}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="returnTime" className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Return Time *
                    </Label>
                    <Input
                      id="returnTime"
                      name="returnTime"
                      type="time"
                      value={formData.returnTime}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                {/* Emergency Contact */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="emergencyContact" className="flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      Emergency Contact *
                    </Label>
                    <Input
                      id="emergencyContact"
                      name="emergencyContact"
                      type="tel"
                      placeholder="+91 XXXXXXXXXX"
                      value={formData.emergencyContact}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="parentPhone" className="flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      {"Parent's Phone *"}
                    </Label>
                    <Input
                      id="parentPhone"
                      name="parentPhone"
                      type="tel"
                      placeholder="+91 XXXXXXXXXX"
                      value={formData.parentPhone}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                {submitError ? (
                  <p className="text-sm font-medium text-destructive">{submitError}</p>
                ) : null}

                {/* Important Note */}
                <div className="flex items-start gap-3 p-4 rounded-lg bg-primary/5 border border-primary/10">
                  <AlertCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">Before submitting:</p>
                    <ul className="text-sm text-muted-foreground mt-1 space-y-0.5 list-disc list-inside">
                      <li>Ensure all contact numbers are correct and reachable</li>
                      <li>Your parents may receive a confirmation call</li>
                      <li>Approval typically takes 24-48 hours</li>
                    </ul>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="flex gap-3 pt-4">
                  <Link href="/outpass" className="flex-1">
                    <Button type="button" variant="outline" className="w-full">
                      Cancel
                    </Button>
                  </Link>
                  <Button 
                    type="submit" 
                    className="flex-1"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <span className="flex items-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        Submitting...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Send className="h-4 w-4" />
                        Submit Request
                      </span>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
