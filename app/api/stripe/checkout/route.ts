import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createCheckoutSession, getOrCreateCustomer, getStripeConfig } from "@/lib/stripe";
import { z } from "zod";

const requestSchema = z.object({
  priceId: z.string(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { priceId } = requestSchema.parse(body);

    const stripeConfig = getStripeConfig();

    if (!stripeConfig.isConfigured) {
      return NextResponse.json(
        { error: "Stripe is not configured" },
        { status: 400 }
      );
    }

    // Verify the price ID matches one of our configured prices
    if (priceId !== stripeConfig.monthlyPriceId && priceId !== stripeConfig.annualPriceId) {
      return NextResponse.json(
        { error: "Invalid price ID" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    if (!supabase) {
      return NextResponse.json({ error: "Service not configured" }, { status: 503 });
    }
    const adminClient = createAdminClient();

    if (!adminClient) {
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

    // Get existing subscription if any
    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .single();

    // Get or create Stripe customer
    const customerId = await getOrCreateCustomer({
      email: user.email!,
      userId: user.id,
      existingCustomerId: subscription?.stripe_customer_id || undefined,
    });

    // Store customer ID if not already stored
    if (!subscription?.stripe_customer_id) {
      await adminClient
        .from("subscriptions")
        .upsert({
          user_id: user.id,
          stripe_customer_id: customerId,
          status: "inactive",
        });
    }

    // Get return URL
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.headers.get("origin") || "";
    const returnUrl = `${appUrl}/account`;

    // Create checkout session
    const session = await createCheckoutSession({
      customerId,
      priceId,
      userId: user.id,
      returnUrl,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Checkout error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
