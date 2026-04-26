"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardHeader } from "@/components/dashboard-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Send,
  Droplets,
  UtensilsCrossed,
  Sparkles,
  Shirt,
  Zap,
  Wrench,
  Shield,
  MoreHorizontal,
  AlertTriangle,
  CheckCircle2,
  EyeOff,
} from "lucide-react";
import Link from "next/link";
import { complaintCategories } from "@/lib/mock-data";
import type { ComplaintCategory, ComplaintPriority } from "@/lib/types";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import { insertComplaint } from "@/lib/supabase-data";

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

export default function NewComplaintPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [formData, setFormData] = useState({
    category: "" as ComplaintCategory | "",
    priority: "medium" as ComplaintPriority,
    title: "",
    description: "",
    isAnonymous: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setIsSubmitting(true);

    const session = await getCurrentSessionUser();
    if (!session || session.role !== "student") {
      setSubmitError("Please sign in as a student to submit a complaint.");
      setIsSubmitting(false);
      return;
    }

    const result = await insertComplaint({
      category: formData.category as ComplaintCategory,
      title: formData.title.trim(),
      description: formData.description.trim(),
      priority: formData.priority,
      isAnonymous: formData.isAnonymous,
      userName: session.fullName,
      roomNumber: session.roomNumber,
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setSubmitError(result.message);
      return;
    }

    setIsSubmitted(true);
    setTimeout(() => {
      router.push(`/complaints/${result.id}`);
    }, 1200);
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen">
        <DashboardHeader 
          title="Submit Complaint"
          subtitle="Report hostel issues"
        />
        <div className="p-4 lg:p-6 flex items-center justify-center min-h-[60vh]">
          <Card className="w-full max-w-md text-center">
            <CardContent className="pt-8 pb-8">
              <div className="h-16 w-16 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="h-8 w-8 text-success" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Complaint Submitted!</h2>
              <p className="text-muted-foreground">
                Your complaint has been registered successfully. You will receive updates on its status.
              </p>
              <div className="mt-6 space-x-3">
                <Link href="/complaints">
                  <Button>View Complaints</Button>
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
        title="Submit Complaint"
        subtitle="Report hostel issues"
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

        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Report an Issue</CardTitle>
              <CardDescription>
                Fill in the details below to submit your complaint. Your issue will be addressed by the hostel administration.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Category Selection */}
                <div className="space-y-3">
                  <Label>Issue Category *</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {complaintCategories.map((cat) => {
                      const Icon = categoryIcons[cat.value];
                      const isSelected = formData.category === cat.value;
                      return (
                        <button
                          key={cat.value}
                          type="button"
                          onClick={() => setFormData({ ...formData, category: cat.value as ComplaintCategory })}
                          className={`flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all ${
                            isSelected
                              ? "border-primary bg-primary/5"
                              : "border-border hover:border-primary/50 hover:bg-muted/50"
                          }`}
                        >
                          <Icon className={`h-6 w-6 mb-2 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                          <span className={`text-sm font-medium ${isSelected ? "text-primary" : "text-foreground"}`}>
                            {cat.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Priority */}
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority Level *</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData({ ...formData, priority: value as ComplaintPriority })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low - Can wait</SelectItem>
                      <SelectItem value="medium">Medium - Should be addressed soon</SelectItem>
                      <SelectItem value="high">High - Needs quick attention</SelectItem>
                      <SelectItem value="urgent">Urgent - Immediate action required</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Title */}
                <div className="space-y-2">
                  <Label htmlFor="title">Subject / Title *</Label>
                  <Input
                    id="title"
                    placeholder="Brief description of the issue"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Detailed Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Provide more details about the issue. Include location, time, and any other relevant information."
                    rows={5}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                  />
                </div>

                {/* Anonymous Option */}
                <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
                  <div className="flex items-start gap-3">
                    <EyeOff className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <Label htmlFor="anonymous" className="font-medium cursor-pointer">
                        Submit Anonymously
                      </Label>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        Your identity will be hidden from the complaint details
                      </p>
                    </div>
                  </div>
                  <Switch
                    id="anonymous"
                    checked={formData.isAnonymous}
                    onCheckedChange={(checked) => setFormData({ ...formData, isAnonymous: checked })}
                  />
                </div>

                {/* Warning for urgent issues */}
                {formData.priority === "urgent" && (
                  <div className="flex items-start gap-3 p-4 rounded-lg bg-warning/10 border border-warning/20">
                    <AlertTriangle className="h-5 w-5 text-warning-foreground flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-warning-foreground">Urgent Complaint</p>
                      <p className="text-sm text-warning-foreground/80">
                        For immediate emergencies, please also use the SOS button or contact the warden directly.
                      </p>
                    </div>
                  </div>
                )}

                {submitError ? (
                  <p className="text-sm font-medium text-destructive">{submitError}</p>
                ) : null}

                {/* Submit Button */}
                <div className="flex gap-3 pt-4">
                  <Link href="/complaints" className="flex-1">
                    <Button type="button" variant="outline" className="w-full">
                      Cancel
                    </Button>
                  </Link>
                  <Button 
                    type="submit" 
                    className="flex-1"
                    disabled={!formData.category || !formData.title || !formData.description || isSubmitting}
                  >
                    {isSubmitting ? (
                      <span className="flex items-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        Submitting...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Send className="h-4 w-4" />
                        Submit Complaint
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
