"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  ArrowLeft,
  Send,
  CheckCircle2,
  Star,
  UtensilsCrossed,
  Sparkles,
  Shield,
  Building2,
  Users,
  MoreHorizontal,
  EyeOff,
} from "lucide-react";
import type { FeedbackCategory } from "@/lib/types";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import { insertFeedback } from "@/lib/supabase-data";

const categories: { value: FeedbackCategory; label: string; icon: React.ElementType; color: string }[] = [
  { value: "food", label: "Food Quality", icon: UtensilsCrossed, color: "bg-orange-100 text-orange-700" },
  { value: "cleaning", label: "Cleaning & Hygiene", icon: Sparkles, color: "bg-blue-100 text-blue-700" },
  { value: "security", label: "Security", icon: Shield, color: "bg-green-100 text-green-700" },
  { value: "facilities", label: "Facilities", icon: Building2, color: "bg-purple-100 text-purple-700" },
  { value: "staff", label: "Staff Behavior", icon: Users, color: "bg-pink-100 text-pink-700" },
  { value: "other", label: "Other", icon: MoreHorizontal, color: "bg-gray-100 text-gray-700" },
];

function NewFeedbackForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") as FeedbackCategory | null;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [formData, setFormData] = useState({
    category: initialCategory || ("" as FeedbackCategory | ""),
    rating: 0,
    comment: "",
    isAnonymous: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setIsSubmitting(true);

    const session = await getCurrentSessionUser();
    if (!session || session.role !== "student") {
      setSubmitError("Please sign in as a student to submit feedback.");
      setIsSubmitting(false);
      return;
    }

    const result = await insertFeedback({
      userName: session.fullName,
      category: formData.category as FeedbackCategory,
      rating: formData.rating,
      comment: formData.comment,
      isAnonymous: formData.isAnonymous,
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setSubmitError(result.message);
      return;
    }

    setIsSubmitted(true);
    setTimeout(() => {
      router.push("/feedback");
    }, 1500);
  };

  if (isSubmitted) {
    return (
      <div className="p-4 lg:p-6 flex items-center justify-center min-h-[60vh]">
        <Card className="w-full max-w-md text-center">
          <CardContent className="pt-8 pb-8">
            <div className="h-16 w-16 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="h-8 w-8 text-success" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Thank you for your feedback!</h2>
            <p className="text-muted-foreground">
              Your feedback helps us improve hostel services for everyone.
            </p>
            <div className="mt-6">
              <Link href="/feedback">
                <Button>Back to Feedback</Button>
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
        <Link href="/feedback">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Feedback
          </Button>
        </Link>
      </div>

      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Submit Feedback</CardTitle>
            <CardDescription>
              Share your experience and help us improve hostel services.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {submitError ? (
                <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2">
                  {submitError}
                </p>
              ) : null}

              {/* Category Selection */}
              <div className="space-y-3">
                <Label>What would you like to give feedback on? *</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {categories.map((cat) => {
                    const isSelected = formData.category === cat.value;
                    return (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => setFormData({ ...formData, category: cat.value })}
                        className={`flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all ${
                          isSelected
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50 hover:bg-muted/50"
                        }`}
                      >
                        <cat.icon className={`h-6 w-6 mb-2 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                        <span className={`text-sm font-medium ${isSelected ? "text-primary" : "text-foreground"}`}>
                          {cat.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Star Rating */}
              <div className="space-y-3">
                <Label>How would you rate your experience? *</Label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFormData({ ...formData, rating: star })}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-8 w-8 transition-colors ${
                          star <= formData.rating
                            ? "text-yellow-500 fill-yellow-500"
                            : "text-muted-foreground/30 hover:text-yellow-400"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-3 text-sm text-muted-foreground">
                    {formData.rating === 0 && "Select a rating"}
                    {formData.rating === 1 && "Poor"}
                    {formData.rating === 2 && "Below Average"}
                    {formData.rating === 3 && "Average"}
                    {formData.rating === 4 && "Good"}
                    {formData.rating === 5 && "Excellent"}
                  </span>
                </div>
              </div>

              {/* Comment */}
              <div className="space-y-2">
                <Label htmlFor="comment">Your Feedback *</Label>
                <Textarea
                  id="comment"
                  placeholder="Share your experience, suggestions, or concerns..."
                  rows={5}
                  value={formData.comment}
                  onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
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
                      Your identity will be hidden from the feedback
                    </p>
                  </div>
                </div>
                <Switch
                  id="anonymous"
                  checked={formData.isAnonymous}
                  onCheckedChange={(checked) => setFormData({ ...formData, isAnonymous: checked })}
                />
              </div>

              {/* Submit Button */}
              <div className="flex gap-3 pt-4">
                <Link href="/feedback" className="flex-1">
                  <Button type="button" variant="outline" className="w-full">
                    Cancel
                  </Button>
                </Link>
                <Button 
                  type="submit" 
                  className="flex-1"
                  disabled={!formData.category || formData.rating === 0 || !formData.comment || isSubmitting}
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Submitting...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Send className="h-4 w-4" />
                      Submit Feedback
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

export default function NewFeedbackPage() {
  return (
    <div className="min-h-screen">
      <DashboardHeader 
        title="Submit Feedback"
        subtitle="Share your experience"
      />
      <Suspense fallback={<div className="p-4 lg:p-6">Loading...</div>}>
        <NewFeedbackForm />
      </Suspense>
    </div>
  );
}
