"use client";

import { useEffect, useState } from "react";
import { WardenHeader } from "@/components/warden-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Filter, Star, Clock, MessageCircle, ThumbsUp, User } from "lucide-react";
import { fetchAllFeedback } from "@/lib/supabase-data";
import type { Feedback } from "@/lib/types";

const categoryColors: Record<string, string> = {
  facilities: "bg-primary/10 text-primary border-primary/20",
  food: "bg-warning/10 text-warning-foreground border-warning/20",
  cleaning: "bg-blue-500/10 text-blue-700 border-blue-500/20",
  security: "bg-destructive/10 text-destructive border-destructive/20",
  staff: "bg-success/10 text-success border-success/20",
  other: "bg-muted text-muted-foreground border-muted",
};

export default function WardenFeedbackPage() {
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const rows = await fetchAllFeedback();
      setFeedback(rows);
      setLoading(false);
    };
    void load();
  }, []);

  const filteredFeedback = feedback.filter((item) => {
    const matchesSearch = item.comment.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const averageRating =
    feedback.length > 0
      ? (feedback.reduce((acc, f) => acc + f.rating, 0) / feedback.length).toFixed(1)
      : "0.0";

  const total = feedback.length;
  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => {
    const count = feedback.filter((f) => f.rating === rating).length;
    return {
      rating,
      count,
      percentage: total > 0 ? (count / total) * 100 : 0,
    };
  });

  return (
    <div className="min-h-screen">
      <WardenHeader title="Student Feedback" subtitle="View and analyze student feedback" />

      <div className="p-4 lg:p-6 space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading feedback…</p>
        ) : null}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Star className="h-6 w-6 text-primary fill-primary" />
                </div>
                <div>
                  <p className="text-3xl font-bold">{averageRating}</p>
                  <p className="text-sm text-muted-foreground">Average Rating</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-success/10">
                  <MessageCircle className="h-6 w-6 text-success" />
                </div>
                <div>
                  <p className="text-3xl font-bold">{feedback.length}</p>
                  <p className="text-sm text-muted-foreground">Total Feedback</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-warning/10">
                  <ThumbsUp className="h-6 w-6 text-warning-foreground" />
                </div>
                <div>
                  <p className="text-3xl font-bold">
                    {feedback.filter((f) => f.rating >= 4).length}
                  </p>
                  <p className="text-sm text-muted-foreground">Positive Reviews</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Rating Distribution */}
        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold mb-4">Rating Distribution</h3>
            <div className="space-y-2">
              {ratingDistribution.map((item) => (
                <div key={item.rating} className="flex items-center gap-3">
                  <div className="flex items-center gap-1 w-16">
                    <span className="text-sm font-medium">{item.rating}</span>
                    <Star className="h-4 w-4 text-primary fill-primary" />
                  </div>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                  <span className="text-sm text-muted-foreground w-12 text-right">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search feedback..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[160px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="food">Food</SelectItem>
                  <SelectItem value="cleaning">Cleaning</SelectItem>
                  <SelectItem value="security">Security</SelectItem>
                  <SelectItem value="facilities">Facilities</SelectItem>
                  <SelectItem value="staff">Staff</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Feedback List */}
        <div className="space-y-3">
          {filteredFeedback.map((item) => (
            <Card key={item.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-muted">
                    <User className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold">
                            {item.isAnonymous ? "Anonymous" : item.userName ?? "Student"}
                          </h3>
                          <Badge variant="outline" className={categoryColors[item.category] ?? categoryColors.other}>
                            {item.category}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-4 w-4 ${
                                star <= item.rating
                                  ? "text-primary fill-primary"
                                  : "text-muted-foreground"
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-sm text-muted-foreground">{item.comment}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {new Date(item.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {filteredFeedback.length === 0 && (
            <Card>
              <CardContent className="p-12 text-center">
                <MessageCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No feedback found.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
