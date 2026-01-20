import { getUser, isUserPro } from "@/lib/auth";
import { getActiveDrill } from "@/lib/drills";
import { getPlanLimits } from "@/lib/entitlements";
import { createClient } from "@/lib/supabase/server";
import { DojoClient } from "@/components/dojo/DojoClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { GoogleAuth } from "@/components/GoogleAuth";
import { AlertCircle, Pen } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DojoPage() {
  const user = await getUser();
  const drill = await getActiveDrill();

  if (!drill) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <Link href="/" className="font-bold text-xl flex items-center gap-2">
              <Pen className="h-6 w-6" />
              AI Creator Arena
            </Link>
            <nav className="flex items-center gap-4">
              <GoogleAuth />
            </nav>
          </div>
        </header>
        <div className="container mx-auto px-4 py-20">
          <Card className="max-w-lg mx-auto text-center">
            <CardHeader>
              <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <CardTitle>No Active Drill</CardTitle>
              <CardDescription>
                There&apos;s no active writing drill at the moment. Check back soon for the next challenge!
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/">
                <Button variant="outline">Return Home</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const isAuthenticated = !!user;
  const isPro = user ? await isUserPro(user.id) : false;
  const limits = getPlanLimits(isPro, !isAuthenticated);

  let runId: string | undefined;
  let genUsed = 0;
  let editUsed = 0;

  // Get or create run for authenticated users
  if (user) {
    const supabase = await createClient();

    if (supabase) {
      // Check for existing active run
      const { data: existingRun } = await supabase
        .from("runs")
        .select("*")
        .eq("user_id", user.id)
        .eq("drill_id", drill.id)
        .eq("status", "active")
        .single();

      if (existingRun) {
        runId = existingRun.id;
        genUsed = existingRun.gen_used;
        editUsed = existingRun.edit_used;
      } else {
        // Check if user already submitted for this drill
        const { data: existingSubmission } = await supabase
          .from("submissions")
          .select("id")
          .eq("user_id", user.id)
          .eq("drill_id", drill.id)
          .single();

        if (!existingSubmission) {
          // Create new run
          const { data: newRun } = await supabase
            .from("runs")
            .insert({
              user_id: user.id,
              drill_id: drill.id,
              gen_budget: limits.genBudget,
              edit_budget: limits.editBudget,
              expires_at: drill.ends_at,
            })
            .select()
            .single();

          if (newRun) {
            runId = newRun.id;
          }
        }
      }
    }
  }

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
            <GoogleAuth />
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <DojoClient
          drill={drill}
          isAuthenticated={isAuthenticated}
          userId={user?.id}
          isPro={isPro}
          runId={runId}
          genBudget={limits.genBudget}
          editBudget={limits.editBudget}
          genUsed={genUsed}
          editUsed={editUsed}
        />
      </main>
    </div>
  );
}
