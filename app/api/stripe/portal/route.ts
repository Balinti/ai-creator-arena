import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createCustomerPortalSession, getStripeConfig } from "@/lib/stripe";

export async function POST(request: NextRequest) {
  try {
    const stripeConfig = getStripeConfig();

    if (!stripeConfig.isConfigured) {
      return NextResponse.json(
        { error: "Stripe is not configured" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    if (!supabase) {
      return NextResponse.json({ error: "Service not configured" }, { status: 503 });
    }

    // Check authentication
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    // Get subscription with customer ID
    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .single();

    if (!subscription?.stripe_customer_id) {
      return NextResponse.json(
        { error: "No subscription found" },
        { status: 404 }
      );
    }

    // Get return URL
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.headers.get("origin") || "";
    const returnUrl = `${appUrl}/account`;

    // Create portal session
    const session = await createCustomerPortalSession({
      customerId: subscription.stripe_customer_id,
      returnUrl,
    });

    // Redirect to portal
    return NextResponse.redirect(session.url);
  } catch (error) {
    console.error("Portal error:", error);

    return NextResponse.json(
      { error: "Failed to create portal session" },
      { status: 500 }
    );
  }
}
