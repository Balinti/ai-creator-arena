import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const requestSchema = z.object({
  runId: z.string().uuid(),
  drillId: z.string().uuid(),
  finalText: z.string().min(1),
  beforeText: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { runId, drillId, finalText, beforeText } = requestSchema.parse(body);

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

    // Get run and verify ownership
    const { data: run, error: runError } = await supabase
      .from("runs")
      .select("*")
      .eq("id", runId)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (runError || !run) {
      return NextResponse.json(
        { error: "Run not found or already submitted" },
        { status: 404 }
      );
    }

    // Check if run has expired
    if (run.expires_at && new Date(run.expires_at) < new Date()) {
      // Mark run as expired
      await supabase
        .from("runs")
        .update({ status: "expired" })
        .eq("id", runId);

      return NextResponse.json(
        { error: "Run has expired" },
        { status: 400 }
      );
    }

    // Calculate word count
    const wordCount = finalText.trim().split(/\s+/).filter(Boolean).length;

    // Create submission
    const { data: submission, error: subError } = await supabase
      .from("submissions")
      .insert({
        run_id: runId,
        user_id: user.id,
        drill_id: drillId,
        final_text: finalText,
        before_text: beforeText,
        word_count: wordCount,
        is_public: true,
      })
      .select()
      .single();

    if (subError) {
      console.error("Error creating submission:", subError);
      return NextResponse.json(
        { error: "Failed to create submission" },
        { status: 500 }
      );
    }

    // Mark run as submitted
    await supabase
      .from("runs")
      .update({ status: "submitted" })
      .eq("id", runId);

    return NextResponse.json({
      submissionId: submission.id,
      wordCount,
      message: "Submission created",
    });
  } catch (error) {
    console.error("Error creating submission:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create submission" },
      { status: 500 }
    );
  }
}
