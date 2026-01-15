import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getUser } from "@/lib/auth";
import { Pen, Target, Users, Award, Zap, BookOpen } from "lucide-react";

export default async function HomePage() {
  const user = await getUser();

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="font-bold text-xl flex items-center gap-2">
            <Pen className="h-6 w-6" />
            AI Creator Arena
          </Link>
          <nav className="flex items-center gap-4">
            {user ? (
              <>
                <Link href="/dashboard">
                  <Button variant="ghost">Dashboard</Button>
                </Link>
                <Link href="/account">
                  <Button variant="outline">Account</Button>
                </Link>
              </>
            ) : (
              <Link href="/auth">
                <Button variant="outline">Sign In</Button>
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="container mx-auto px-4 py-20 text-center">
          <Badge className="mb-4" variant="secondary">
            Weekly Writing Challenges
          </Badge>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
            Sharpen Your Writing Skills
            <br />
            <span className="text-muted-foreground">in the AI Writing Dojo</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Weekly constrained writing drills with verified AI generations,
            rubric scorecards, blind peer critique, and shareable artifacts.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/dojo">
              <Button size="lg" className="text-lg px-8">
                <Zap className="mr-2 h-5 w-5" />
                Try it now
              </Button>
            </Link>
            <Link href="/auth">
              <Button size="lg" variant="outline" className="text-lg px-8">
                Create free account
              </Button>
            </Link>
          </div>
          <p className="text-sm text-muted-foreground mt-4">
            No signup required to try. Complete a full drill before creating an account.
          </p>
        </section>

        {/* How it Works */}
        <section className="bg-muted/50 py-20">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              <Card>
                <CardHeader>
                  <Target className="h-10 w-10 mb-2 text-primary" />
                  <CardTitle>1. Get Your Drill</CardTitle>
                  <CardDescription>
                    Each week features a new writing challenge with specific constraints and requirements.
                  </CardDescription>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader>
                  <Pen className="h-10 w-10 mb-2 text-primary" />
                  <CardTitle>2. Generate & Edit</CardTitle>
                  <CardDescription>
                    Use AI-assisted generation within fixed parameters, then refine with your own edits.
                  </CardDescription>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader>
                  <Award className="h-10 w-10 mb-2 text-primary" />
                  <CardTitle>3. Get Scored</CardTitle>
                  <CardDescription>
                    Receive detailed rubric-based feedback and share your before/after artifacts.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12">Features</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    Constrained Writing
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  Each drill has specific constraints like word limits, required elements, or forbidden words that challenge your creativity.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5" />
                    AI-Powered Generation
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  Server-side generations ensure fair play. All outputs are logged with full provenance for verification.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Rubric Scorecards
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  Get detailed scores on clarity, voice consistency, constraint adherence, originality, and edit quality.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Blind Peer Critique
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  Review others&apos; work and receive feedback through our blind peer review system.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5" />
                    Shareable Artifacts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  Export and share your before/after work with verification badges showing AI provenance.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Pen className="h-5 w-5" />
                    Weekly Challenges
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  New drills every week keep you engaged and constantly improving your writing craft.
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-primary text-primary-foreground py-20">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to Start Training?</h2>
            <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
              Jump into this week&apos;s drill and see how you measure up. No account needed to get started.
            </p>
            <Link href="/dojo">
              <Button size="lg" variant="secondary" className="text-lg px-8">
                Enter the Dojo
              </Button>
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} AI Creator Arena. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
