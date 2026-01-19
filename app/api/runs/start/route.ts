import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isUserPro } from "@/lib/auth";
import { getPlanLimits } from "@/lib/entitlements";
import { z } from "zod";

const requestSchema = z.object({
  drillId: z.string().uuid(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { drillId } = requestSchema.parse(body);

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

    // Check if drill exists and is active
    const { data: drill, error: drillError } = await supabase
      .from("drills")
      .select("*")
      .eq("id", drillId)
      .eq("status", "active")
      .single();

    if (drillError || !drill) {
      return NextResponse.json(
        { error: "Drill not found or not active" },
        { status: 404 }
      );
    }

    // Check if user already has an active run for this drill
    const { data: existingRun } = await supabase
      .from("runs")
      .select("*")
      .eq("user_id", user.id)
      .eq("drill_id", drillId)
      .eq("status", "active")
      .single();

    if (existingRun) {
      return NextResponse.json({
        run: existingRun,
        message: "Using existing run",
      });
    }

    // Check if user already submitted for this drill
    const { data: existingSubmission } = await supabase
      .from("submissions")
      .select("id")
      .eq("user_id", user.id)
      .eq("drill_id", drillId)
      .single();

    if (existingSubmission) {
      return NextResponse.json(
        { error: "You have already submitted for this drill" },
        { status: 400 }
      );
    }

    // Get user's plan limits
    const isPro = await isUserPro(user.id);
    const limits = getPlanLimits(isPro);

    // Create new run
    const { data: newRun, error: runError } = await supabase
      .from("runs")
      .insert({
        user_id: user.id,
        drill_id: drillId,
        gen_budget: limits.genBudget,
        edit_budget: limits.editBudget,
        expires_at: drill.ends_at,
      })
      .select()
      .single();

    if (runError) {
      console.error("Error creating run:", runError);
      return NextResponse.json(
        { error: "Failed to create run" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      run: newRun,
      message: "Run created",
    });
  } catch (error) {
    console.error("Error starting run:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to start run" },
      { status: 500 }
    );
  }
}
