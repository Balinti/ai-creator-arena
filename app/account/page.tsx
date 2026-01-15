import { requireAuth, getUserProfile, getUserSubscription } from "@/lib/auth";
import { getStripeConfig } from "@/lib/stripe";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { UpgradeCard } from "@/components/pricing/UpgradeCard";
import Link from "next/link";
import { Pen, User, CreditCard, LogOut } from "lucide-react";
import { SignOutButton } from "./SignOutButton";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireAuth();
  const profile = await getUserProfile(user.id);
  const subscription = await getUserSubscription(user.id);
  const stripeConfig = getStripeConfig();

  const isPro = subscription?.status === "active" || subscription?.status === "trialing";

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
            <Link href="/dashboard">
              <Button variant="ghost">Dashboard</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <h1 className="text-3xl font-bold mb-8">Account Settings</h1>

        <div className="grid gap-6">
          {/* Profile */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm text-muted-foreground">Email</label>
                <p className="font-medium">{user.email}</p>
              </div>
              <div>
                <label className="text-sm text-muted-foreground">Display Name</label>
                <p className="font-medium">{profile?.display_name || user.email}</p>
              </div>
              <div>
                <label className="text-sm text-muted-foreground">Member Since</label>
                <p className="font-medium">
                  {new Date(profile?.created_at || user.created_at).toLocaleDateString()}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Subscription */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Subscription
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Current Plan</p>
                  <p className="text-sm text-muted-foreground">
                    {isPro ? "Pro subscription active" : "Free tier"}
                  </p>
                </div>
                <Badge variant={isPro ? "default" : "secondary"}>
                  {isPro ? "Pro" : "Free"}
                </Badge>
              </div>

              {subscription?.current_period_end && isPro && (
                <div>
                  <p className="text-sm text-muted-foreground">
                    Next billing date:{" "}
                    {new Date(subscription.current_period_end).toLocaleDateString()}
                  </p>
                </div>
              )}

              <Separator />

              {isPro && subscription?.stripe_customer_id ? (
                <form action="/api/stripe/portal" method="POST">
                  <Button type="submit" variant="outline">
                    Manage Subscription
                  </Button>
                </form>
              ) : (
                <UpgradeCard
                  isConfigured={stripeConfig.isConfigured}
                  monthlyPriceId={stripeConfig.monthlyPriceId}
                  annualPriceId={stripeConfig.annualPriceId}
                  currentPlan={isPro ? "pro" : "free"}
                />
              )}
            </CardContent>
          </Card>

          {/* Usage Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Plan Features</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Generations per run</p>
                  <p className="font-medium">{isPro ? "10" : "3"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Share watermark</p>
                  <p className="font-medium">{isPro ? "None" : "Visible"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Version history</p>
                  <p className="font-medium">{isPro ? "Available" : "Not available"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Peer critique</p>
                  <p className="font-medium">Available</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Sign Out */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LogOut className="h-5 w-5" />
                Sign Out
              </CardTitle>
              <CardDescription>
                Sign out of your account on this device
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SignOutButton />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
