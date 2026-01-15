import { seedDefaultDrill } from "@/lib/drills";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CheckCircle, AlertCircle, Pen } from "lucide-react";

interface PageProps {
  searchParams: Promise<{ secret?: string }>;
}

export default async function AdminSeedPage({ searchParams }: PageProps) {
  const { secret } = await searchParams;
  const adminSecret = process.env.ADMIN_SEED_SECRET;

  // Check if admin seed is configured and secret matches
  if (!adminSecret) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardHeader>
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <CardTitle className="text-center">Not Found</CardTitle>
            <CardDescription className="text-center">
              This page does not exist.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Link href="/">
              <Button variant="outline">Go Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (secret !== adminSecret) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardHeader>
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-destructive" />
            <CardTitle className="text-center">Unauthorized</CardTitle>
            <CardDescription className="text-center">
              Invalid or missing secret key.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Link href="/">
              <Button variant="outline">Go Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Seed the default drill
  const result = await seedDefaultDrill();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="font-bold text-xl flex items-center gap-2">
            <Pen className="h-6 w-6" />
            AI Creator Arena
          </Link>
          <Badge variant="secondary">Admin</Badge>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <Card>
          <CardHeader>
            {result.success ? (
              <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
            ) : (
              <AlertCircle className="h-12 w-12 mx-auto mb-4 text-destructive" />
            )}
            <CardTitle className="text-center">
              {result.success ? "Seed Complete" : "Seed Failed"}
            </CardTitle>
            <CardDescription className="text-center">
              {result.success
                ? result.drill
                  ? "Default drill has been created."
                  : "An active drill already exists."
                : result.error}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {result.drill && (
              <div className="bg-muted p-4 rounded-lg">
                <h3 className="font-medium mb-2">{result.drill.title}</h3>
                <p className="text-sm text-muted-foreground mb-2">
                  {result.drill.prompt.substring(0, 200)}...
                </p>
                <div className="flex gap-2">
                  <Badge variant="outline">
                    Starts: {new Date(result.drill.starts_at).toLocaleDateString()}
                  </Badge>
                  <Badge variant="outline">
                    Ends: {new Date(result.drill.ends_at).toLocaleDateString()}
                  </Badge>
                </div>
              </div>
            )}

            <div className="flex gap-4 justify-center">
              <Link href="/dojo">
                <Button>Go to Dojo</Button>
              </Link>
              <Link href="/">
                <Button variant="outline">Go Home</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
