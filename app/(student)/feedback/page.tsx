"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  MessageCircle,
  Star,
  UtensilsCrossed,
  Sparkles,
  Shield,
  Building2,
  Users,
  MoreHorizontal,
  Clock,
} from "lucide-react";
import { fetchMyFeedback } from "@/lib/supabase-data";
import type { Feedback, FeedbackCategory } from "@/lib/types";

const categoryConfig: Record<FeedbackCategory, { icon: React.ElementType; label: string; color: string }> = {
  food: { icon: UtensilsCrossed, label: "Food", color: "bg-orange-100 text-orange-700" },
  cleaning: { icon: Sparkles, label: "Cleaning", color: "bg-blue-100 text-blue-700" },
  security: { icon: Shield, label: "Security", color: "bg-green-100 text-green-700" },
  facilities: { icon: Building2, label: "Facilities", color: "bg-purple-100 text-purple-700" },
  staff: { icon: Users, label: "Staff", color: "bg-pink-100 text-pink-700" },
  other: { icon: MoreHorizontal, label: "Other", color: "bg-gray-100 text-gray-700" },
};

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-4 w-4 ${
            star <= rating ? "text-yellow-500 fill-yellow-500" : "text-muted-foreground/30"
          }`}
        />
      ))}
    </div>
  );
}

export default function FeedbackPage() {
  const [myFeedback, setMyFeedback] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const rows = await fetchMyFeedback();
      setMyFeedback(rows);
      setLoading(false);
    };
    void load();
  }, []);

  return (
    <div className="min-h-screen">
      <DashboardHeader 
        title="Feedback"
        subtitle="Share your experience and suggestions"
      />

      <div className="p-4 lg:p-6 space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading feedback…</p>
        ) : null}

        {/* Quick Feedback Cards */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Quick Feedback</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {Object.entries(categoryConfig).map(([key, config]) => {
              const Icon = config.icon;
              return (
                <Link key={key} href={`/feedback/new?category=${key}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer group h-full">
                    <CardContent className="p-4 flex flex-col items-center text-center gap-3">
                      <div className={`p-3 rounded-xl ${config.color} group-hover:scale-110 transition-transform`}>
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
          <h2 className="text-lg font-semibold">My Feedback History</h2>
          <Link href="/feedback/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Submit Feedback
            </Button>
          </Link>
        </div>

        {/* Feedback List */}
        <Card>
          <CardContent className="p-0">
            {myFeedback.length === 0 ? (
              <div className="text-center py-12">
                <MessageCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="font-medium">No feedback submitted yet</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Your feedback helps improve hostel services
                </p>
                <Link href="/feedback/new">
                  <Button className="mt-4">Submit Feedback</Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y">
                {myFeedback.map((feedback) => {
                  const config = categoryConfig[feedback.category];
                  const Icon = config.icon;
                  
                  return (
                    <div key={feedback.id} className="p-5">
                      <div className="flex items-start gap-4">
                        <div className={`p-2.5 rounded-lg ${config.color}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-4 flex-wrap">
                            <div className="flex items-center gap-3">
                              <Badge variant="outline">{config.label}</Badge>
                              <StarRating rating={feedback.rating} />
                              {feedback.isAnonymous && (
                                <Badge variant="secondary" className="text-xs">Anonymous</Badge>
                              )}
                            </div>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(feedback.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                          <p className="text-muted-foreground mt-2">{feedback.comment}</p>
                        </div>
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
