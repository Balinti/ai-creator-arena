import { requireAuth, isUserPro } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getStripeConfig } from "@/lib/stripe";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UpgradeCard } from "@/components/pricing/UpgradeCard";
import Link from "next/link";
import { Pen, Trophy, Target, Clock, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireAuth();
  const supabase = await createClient();
  const isPro = await isUserPro(user.id);
  const stripeConfig = getStripeConfig();

  // Fetch recent submissions
  let submissions = null;
  if (supabase) {
    const result = await supabase
      .from("submissions")
      .select(`
        *,
        drill:drills(title),
        evaluation:evaluations(rubric_scores, overall_summary)
      `)
      .eq("user_id", user.id)
      .order("submitted_at", { ascending: false })
      .limit(10);
    submissions = result.data;
  }

  // Calculate stats
  const totalSubmissions = submissions?.length || 0;
  const avgScore = submissions?.length
    ? (
        submissions.reduce((acc, sub) => {
          if (sub.evaluation?.rubric_scores) {
            const scores = sub.evaluation.rubric_scores;
            return (
              acc +
              (scores.clarity +
                scores.voice_consistency +
                scores.constraint_adherence +
                scores.originality +
                scores.edit_quality) /
                5
            );
          }
          return acc;
        }, 0) / submissions.length
      ).toFixed(1)
    : "0";

  // Calculate streak (consecutive weeks with submissions)
  const streak = calculateStreak(submissions || []);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="font-bold text-xl flex items-center gap-2">
            <Pen className="h-6 w-6" />
            AI Creator Arena
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/dojo">
              <Button variant="ghost">Dojo</Button>
            </Link>
            <Link href="/account">
              <Button variant="outline">Account</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <h1 className="text-3xl font-bold mb-8">Dashboard</h1>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Trophy className="h-4 w-4" />
                Total Submissions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{totalSubmissions}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Average Score
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{avgScore}/10</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Current Streak
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{streak} weeks</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Recent Submissions */}
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Submissions</CardTitle>
                <CardDescription>Your latest drill entries</CardDescription>
              </CardHeader>
              <CardContent>
                {submissions && submissions.length > 0 ? (
                  <div className="space-y-4">
                    {submissions.map((sub) => {
                      const scores = sub.evaluation?.rubric_scores;
                      const avg = scores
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
                        <div
                          key={sub.id}
                          className="flex items-center justify-between p-4 border rounded-lg"
                        >
                          <div className="flex-1">
                            <h4 className="font-medium">{sub.drill?.title}</h4>
                            <p className="text-sm text-muted-foreground">
                              {new Date(sub.submitted_at).toLocaleDateString()} ·{" "}
                              {sub.word_count} words
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            {avg && (
                              <Badge
                                variant={
                                  parseFloat(avg) >= 7
                                    ? "default"
                                    : parseFloat(avg) >= 5
                                      ? "secondary"
                                      : "outline"
                                }
                              >
                                {avg}/10
                              </Badge>
                            )}
                            <Link href={`/share/${sub.id}`}>
                              <Button variant="ghost" size="sm">
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No submissions yet.</p>
                    <Link href="/dojo">
                      <Button className="mt-4">Start Your First Drill</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Score Progress */}
            {submissions && submissions.length > 1 && (
              <Card>
                <CardHeader>
                  <CardTitle>Score Progression</CardTitle>
                  <CardDescription>
                    Track your improvement over time
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {submissions.slice(0, 5).map((sub, index) => {
                      const scores = sub.evaluation?.rubric_scores;
                      const avg = scores
                        ? (
                            (scores.clarity +
                              scores.voice_consistency +
                              scores.constraint_adherence +
                              scores.originality +
                              scores.edit_quality) /
                            5
                          )
                        : 0;
                      const prevSub = submissions[index + 1];
                      const prevScores = prevSub?.evaluation?.rubric_scores;
                      const prevAvg = prevScores
                        ? (
                            (prevScores.clarity +
                              prevScores.voice_consistency +
                              prevScores.constraint_adherence +
                              prevScores.originality +
                              prevScores.edit_quality) /
                            5
                          )
                        : 0;
                      const delta = avg - prevAvg;

                      return (
                        <div key={sub.id} className="flex items-center gap-4">
                          <div className="w-24 text-sm text-muted-foreground">
                            {new Date(sub.submitted_at).toLocaleDateString(
                              "en-US",
                              { month: "short", day: "numeric" }
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="h-2 bg-muted rounded-full overflow-hidden">
                              <div
                                className="h-full bg-primary transition-all"
                                style={{ width: `${avg * 10}%` }}
                              />
                            </div>
                          </div>
                          <div className="w-16 text-right font-mono">
                            {avg.toFixed(1)}
                          </div>
                          {prevSub && (
                            <div
                              className={`w-12 text-right text-sm ${
                                delta > 0
                                  ? "text-green-500"
                                  : delta < 0
                                    ? "text-red-500"
                                    : "text-muted-foreground"
                              }`}
                            >
                              {delta > 0 ? "+" : ""}
                              {delta.toFixed(1)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Current Plan */}
            <Card>
              <CardHeader>
                <CardTitle>Current Plan</CardTitle>
              </CardHeader>
              <CardContent>
                <Badge variant={isPro ? "default" : "secondary"} className="mb-4">
                  {isPro ? "Pro" : "Free"}
                </Badge>
                <ul className="text-sm space-y-2 text-muted-foreground">
                  <li>
                    {isPro ? "10" : "3"} generations per run
                  </li>
                  <li>
                    {isPro ? "No watermark" : "Watermarked shares"}
                  </li>
                  <li>
                    {isPro ? "Version history access" : "No version history"}
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* Upgrade Card */}
            <UpgradeCard
              isConfigured={stripeConfig.isConfigured}
              monthlyPriceId={stripeConfig.monthlyPriceId}
              annualPriceId={stripeConfig.annualPriceId}
              currentPlan={isPro ? "pro" : "free"}
            />

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link href="/dojo" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Pen className="mr-2 h-4 w-4" />
                    Start New Drill
                  </Button>
                </Link>
                <Link href="/account" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    Manage Account
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

function calculateStreak(
  submissions: Array<{ submitted_at: string }>
): number {
  if (!submissions.length) return 0;

  const weeks = new Set<string>();
  submissions.forEach((sub) => {
    const date = new Date(sub.submitted_at);
    const weekStart = new Date(date);
    weekStart.setDate(date.getDate() - date.getDay());
    weeks.add(weekStart.toISOString().split("T")[0]);
  });

  const sortedWeeks = Array.from(weeks).sort().reverse();
  let streak = 0;
  const now = new Date();
  const currentWeekStart = new Date(now);
  currentWeekStart.setDate(now.getDate() - now.getDay());
  const currentWeekStr = currentWeekStart.toISOString().split("T")[0];

  for (let i = 0; i < sortedWeeks.length; i++) {
    const expectedWeek = new Date(currentWeekStart);
    expectedWeek.setDate(expectedWeek.getDate() - i * 7);
    const expectedStr = expectedWeek.toISOString().split("T")[0];

    if (sortedWeeks[i] === expectedStr || sortedWeeks[i] === currentWeekStr) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}
