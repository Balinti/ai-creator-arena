"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Loader2, Sparkles } from "lucide-react";

interface UpgradeCardProps {
  isConfigured: boolean;
  monthlyPriceId?: string;
  annualPriceId?: string;
  currentPlan: "free" | "pro";
}

export function UpgradeCard({
  isConfigured,
  monthlyPriceId,
  annualPriceId,
  currentPlan,
}: UpgradeCardProps) {
  const [loading, setLoading] = useState<"monthly" | "annual" | null>(null);

  if (!isConfigured || currentPlan === "pro") {
    if (currentPlan === "pro") {
      return (
        <Card className="border-primary">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Pro Plan
              </CardTitle>
              <Badge>Active</Badge>
            </div>
            <CardDescription>
              You have access to all Pro features
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-500" />
                10 generations per run
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-500" />
                No watermark on shares
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-500" />
                Prompt & version history
              </li>
            </ul>
          </CardContent>
        </Card>
      );
    }
    return null;
  }

  const handleCheckout = async (priceId: string, type: "monthly" | "annual") => {
    setLoading(type);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId }),
      });

      const data = await res.json();

      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      console.error("Checkout error:", error);
    } finally {
      setLoading(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          Upgrade to Pro
        </CardTitle>
        <CardDescription>
          Unlock more generations, no watermarks, and version history
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            10 generations per run (vs 3)
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            No watermark on share pages
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            View prompt & version history
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            Priority support
          </li>
        </ul>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {monthlyPriceId && (
            <Button
              onClick={() => handleCheckout(monthlyPriceId, "monthly")}
              disabled={loading !== null}
              className="flex-1"
            >
              {loading === "monthly" && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Monthly
            </Button>
          )}
          {annualPriceId && (
            <Button
              onClick={() => handleCheckout(annualPriceId, "annual")}
              disabled={loading !== null}
              variant="secondary"
              className="flex-1"
            >
              {loading === "annual" && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Annual
              <Badge variant="outline" className="ml-2">Save 20%</Badge>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
