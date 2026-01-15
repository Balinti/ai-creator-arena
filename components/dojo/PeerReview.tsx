"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Send, Users } from "lucide-react";

interface Submission {
  id: string;
  final_text: string;
  drill_title: string;
}

interface PeerReviewProps {
  isAuthenticated: boolean;
  drillId: string;
  onReviewSubmitted?: () => void;
}

export function PeerReview({ isAuthenticated, drillId, onReviewSubmitted }: PeerReviewProps) {
  const [loading, setLoading] = useState(false);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [noSubmissions, setNoSubmissions] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [answers, setAnswers] = useState({
    overall_impression: "",
    strongest_aspect: "",
    improvement_suggestion: "",
    constraint_compliance: "",
  });

  const fetchNextSubmission = async () => {
    setLoading(true);
    setNoSubmissions(false);

    try {
      const res = await fetch("/api/reviews/next");
      const data = await res.json();

      if (data.none) {
        setNoSubmissions(true);
      } else {
        setSubmission(data.submission);
      }
    } catch {
      setNoSubmissions(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!submission) return;

    setLoading(true);
    try {
      await fetch("/api/reviews/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: submission.id,
          drillId,
          answers,
        }),
      });
      setSubmitted(true);
      onReviewSubmitted?.();
    } catch (error) {
      console.error("Error submitting review:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Peer Critique
          </CardTitle>
          <CardDescription>
            Participate in blind peer reviews to give and receive feedback
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <Badge variant="secondary" className="mb-4">Account Required</Badge>
            <p className="text-muted-foreground">
              Create a free account to participate in peer critique and help the community improve.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (submitted) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <div className="text-4xl mb-4">Thank you!</div>
          <p className="text-muted-foreground">
            Your review has been submitted. The author will see your feedback anonymously.
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => {
              setSubmitted(false);
              setSubmission(null);
              setAnswers({
                overall_impression: "",
                strongest_aspect: "",
                improvement_suggestion: "",
                constraint_compliance: "",
              });
            }}
          >
            Review another submission
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (noSubmissions) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="text-muted-foreground mb-4">
            No submissions available for review right now. Check back later!
          </p>
          <Button variant="outline" onClick={fetchNextSubmission} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!submission) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Peer Critique
          </CardTitle>
          <CardDescription>
            Review a fellow writer&apos;s submission and provide constructive feedback
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={fetchNextSubmission} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Get a submission to review
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Review Submission</CardTitle>
        <CardDescription>
          This submission is from: {submission.drill_title}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Submission text */}
        <div className="bg-muted p-4 rounded-lg">
          <Label className="text-xs text-muted-foreground mb-2 block">Submission to review</Label>
          <p className="whitespace-pre-wrap text-sm">{submission.final_text}</p>
        </div>

        {/* Review form */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Overall Impression</Label>
            <Select
              value={answers.overall_impression}
              onValueChange={(v) => setAnswers({ ...answers, overall_impression: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select your impression" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="excellent">Excellent - Highly engaging</SelectItem>
                <SelectItem value="good">Good - Solid work</SelectItem>
                <SelectItem value="average">Average - Room for improvement</SelectItem>
                <SelectItem value="needs_work">Needs Work - Significant issues</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>What was the strongest aspect?</Label>
            <Textarea
              placeholder="Identify what worked well..."
              value={answers.strongest_aspect}
              onChange={(e) => setAnswers({ ...answers, strongest_aspect: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>What could be improved?</Label>
            <Textarea
              placeholder="Provide constructive suggestions..."
              value={answers.improvement_suggestion}
              onChange={(e) => setAnswers({ ...answers, improvement_suggestion: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Did the submission follow the constraints?</Label>
            <Select
              value={answers.constraint_compliance}
              onValueChange={(v) => setAnswers({ ...answers, constraint_compliance: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Rate constraint compliance" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fully">Fully - All constraints met</SelectItem>
                <SelectItem value="mostly">Mostly - Minor issues</SelectItem>
                <SelectItem value="partially">Partially - Some constraints missed</SelectItem>
                <SelectItem value="not_at_all">Not at all - Major violations</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={handleSubmitReview}
            disabled={
              loading ||
              !answers.overall_impression ||
              !answers.strongest_aspect ||
              !answers.improvement_suggestion ||
              !answers.constraint_compliance
            }
            className="w-full"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Send className="mr-2 h-4 w-4" />
            Submit Review
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
