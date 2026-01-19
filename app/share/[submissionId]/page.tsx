import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle, Pen, ExternalLink, Award } from "lucide-react";
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ submissionId: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { submissionId } = await params;
  const adminClient = createAdminClient();

  if (!adminClient) {
    return notFound();
  }

  const { data: submission } = await adminClient
    .from("submissions")
    .select(`
      *,
      drill:drills(title),
      evaluation:evaluations(*)
    `)
    .eq("id", submissionId)
    .eq("is_public", true)
    .single();

  if (!submission) {
    return {
      title: "Submission Not Found | AI Creator Arena",
    };
  }

  const drillTitle = submission.drill?.title || "Writing Drill";
  const avgScore = submission.evaluation
    ? (
        (submission.evaluation.rubric_scores.clarity +
          submission.evaluation.rubric_scores.voice_consistency +
          submission.evaluation.rubric_scores.constraint_adherence +
          submission.evaluation.rubric_scores.originality +
          submission.evaluation.rubric_scores.edit_quality) /
        5
      ).toFixed(1)
    : "N/A";

  return {
    title: `${drillTitle} Submission | AI Creator Arena`,
    description: `Score: ${avgScore}/10 - ${submission.evaluation?.overall_summary || "View this writing drill submission"}`,
    openGraph: {
      title: `${drillTitle} - Score: ${avgScore}/10`,
      description: submission.evaluation?.overall_summary || "View this writing drill submission",
      type: "article",
    },
  };
}

export default async function SharePage({ params }: PageProps) {
  const { submissionId } = await params;
  const adminClient = createAdminClient();

  if (!adminClient) {
    notFound();
  }

  // Fetch submission with drill and evaluation
  const { data: submission } = await adminClient
    .from("submissions")
    .select(`
      *,
      drill:drills(*),
      evaluation:evaluations(*),
      profile:profiles(display_name)
    `)
    .eq("id", submissionId)
    .eq("is_public", true)
    .single();

  if (!submission) {
    notFound();
  }

  // Check if user has pro subscription (for watermark)
  const { data: subscription } = await adminClient
    .from("subscriptions")
    .select("status")
    .eq("user_id", submission.user_id)
    .single();

  const isPro = subscription?.status === "active" || subscription?.status === "trialing";
  const showWatermark = !isPro;

  const scores = submission.evaluation?.rubric_scores;
  const avgScore = scores
    ? (
        (scores.clarity +
          scores.voice_consistency +
          scores.constraint_adherence +
          scores.originality +
          scores.edit_quality) /
        5
      ).toFixed(1)
    : null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="font-bold text-xl flex items-center gap-2">
            <Pen className="h-6 w-6" />
            AI Creator Arena
          </Link>
          <Link href="/dojo">
            <Button>Try It Yourself</Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header Card */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl">{submission.drill?.title}</CardTitle>
                <CardDescription>
                  Submitted on {new Date(submission.submitted_at).toLocaleDateString()}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Verified
                </Badge>
                {avgScore && (
                  <Badge className="text-lg px-3 py-1">
                    {avgScore}/10
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Submission Content */}
        <Card className="mb-6 relative">
          {showWatermark && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="absolute -rotate-45 text-muted-foreground/10 text-6xl font-bold whitespace-nowrap top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                AI Creator Arena - Free Tier
              </div>
            </div>
          )}
          <CardHeader>
            <CardTitle>Final Submission</CardTitle>
            <CardDescription>
              {submission.word_count} words
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none">
              <p className="whitespace-pre-wrap">{submission.final_text}</p>
            </div>
          </CardContent>
        </Card>

        {/* Before/After Comparison */}
        {submission.before_text && submission.before_text !== submission.final_text && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Before Editing</CardTitle>
              <CardDescription>
                Original AI-generated or initial text
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted p-4 rounded-lg">
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {submission.before_text}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Scorecard */}
        {submission.evaluation && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                Evaluation Scorecard
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Score Grid */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {Object.entries(scores || {}).map(([key, value]) => {
                  const labels: Record<string, string> = {
                    clarity: "Clarity",
                    voice_consistency: "Voice",
                    constraint_adherence: "Constraints",
                    originality: "Originality",
                    edit_quality: "Editing",
                  };
                  return (
                    <div key={key} className="text-center">
                      <div className="text-2xl font-bold">{String(value)}</div>
                      <div className="text-xs text-muted-foreground">
                        {labels[key] || key}
                      </div>
                    </div>
                  );
                })}
              </div>

              <Separator />

              {/* Feedback */}
              <div className="space-y-3">
                <h4 className="font-medium">Detailed Feedback</h4>
                {submission.evaluation.rubric_scores && (
                  <div className="grid gap-2 text-sm">
                    {Object.keys(submission.evaluation.rubric_scores).map((key) => {
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      const evalData = submission.evaluation as any;
                      const feedbackText = evalData?.feedback?.[key];
                      return feedbackText ? (
                        <div key={key} className="flex gap-2">
                          <span className="font-medium capitalize min-w-[100px]">
                            {key.replace("_", " ")}:
                          </span>
                          <span className="text-muted-foreground">
                            {feedbackText}
                          </span>
                        </div>
                      ) : null;
                    })}
                  </div>
                )}
              </div>

              <Separator />

              {/* Overall Summary */}
              <div>
                <h4 className="font-medium mb-2">Overall Assessment</h4>
                <p className="text-muted-foreground">
                  {submission.evaluation.overall_summary}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* CTA */}
        <Card className="bg-primary text-primary-foreground">
          <CardContent className="py-8 text-center">
            <h3 className="text-xl font-bold mb-2">Want to try the Writing Dojo?</h3>
            <p className="opacity-90 mb-4">
              Test your writing skills with weekly constrained writing drills
            </p>
            <Link href="/dojo">
              <Button variant="secondary" size="lg">
                <ExternalLink className="mr-2 h-4 w-4" />
                Start Your Drill
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Footer Note */}
        <div className="mt-6 text-center text-sm text-muted-foreground">
          <p>
            This submission was verified through AI Creator Arena.
            {submission.evaluation?.evaluator_model && (
              <> Evaluated by {submission.evaluation.evaluator_model}.</>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
