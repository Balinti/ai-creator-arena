import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUserPro } from "@/lib/auth";
import { getPlanLimits } from "@/lib/entitlements";
import { z } from "zod";

const anonPayloadSchema = z.object({
  draftText: z.string().optional(),
  beforeText: z.string().optional(),
  genUsed: z.number().optional(),
  editUsed: z.number().optional(),
  anonRunId: z.string().optional(),
  evaluation: z.object({
    scores: z.object({
      clarity: z.number(),
      voice_consistency: z.number(),
      constraint_adherence: z.number(),
      originality: z.number(),
      edit_quality: z.number(),
    }),
    feedback: z.object({
      clarity: z.string(),
      voice_consistency: z.string(),
      constraint_adherence: z.string(),
      originality: z.string(),
      edit_quality: z.string(),
    }),
    overall_summary: z.string(),
  }).optional(),
  drillId: z.string().uuid(),
});

const requestSchema = z.object({
  anonPayload: anonPayloadSchema,
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { anonPayload } = requestSchema.parse(body);

    const supabase = await createClient();
    const adminClient = createAdminClient();

    if (!supabase || !adminClient) {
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

    // If no meaningful data to migrate
    if (!anonPayload.draftText) {
      return NextResponse.json({
        message: "No data to migrate",
        migrated: false,
      });
    }

    // Check if drill exists
    const { data: drill } = await adminClient
      .from("drills")
      .select("*")
      .eq("id", anonPayload.drillId)
      .single();

    // Use the original drill or fallback to creating a practice drill entry
    let drillId = anonPayload.drillId;

    if (!drill) {
      // Check if we already have a practice drill for imports
      const { data: practiceDrill } = await adminClient
        .from("drills")
        .select("id")
        .eq("title", "Practice (Imported)")
        .single();

      if (practiceDrill) {
        drillId = practiceDrill.id;
      } else {
        // Create a practice drill
        const { data: newDrill } = await adminClient
          .from("drills")
          .insert({
            title: "Practice (Imported)",
            prompt: "Imported from anonymous session",
            constraints: {},
            rubric: {},
            starts_at: new Date().toISOString(),
            ends_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
            status: "completed",
          })
          .select()
          .single();

        if (newDrill) {
          drillId = newDrill.id;
        }
      }
    }

    // Check if user already has a submission for this drill
    const { data: existingSubmission } = await supabase
      .from("submissions")
      .select("id")
      .eq("user_id", user.id)
      .eq("drill_id", drillId)
      .single();

    if (existingSubmission) {
      return NextResponse.json({
        message: "Submission already exists for this drill",
        migrated: false,
      });
    }

    // Get user plan limits
    const isPro = await isUserPro(user.id);
    const limits = getPlanLimits(isPro);

    // Create a run
    const { data: run, error: runError } = await adminClient
      .from("runs")
      .insert({
        user_id: user.id,
        drill_id: drillId,
        status: "submitted",
        gen_budget: limits.genBudget,
        edit_budget: limits.editBudget,
        gen_used: anonPayload.genUsed || 0,
        edit_used: anonPayload.editUsed || 0,
      })
      .select()
      .single();

    if (runError || !run) {
      console.error("Error creating run:", runError);
      return NextResponse.json(
        { error: "Failed to create run" },
        { status: 500 }
      );
    }

    // Calculate word count
    const wordCount = anonPayload.draftText.trim().split(/\s+/).filter(Boolean).length;

    // Create submission
    const { data: submission, error: subError } = await adminClient
      .from("submissions")
      .insert({
        run_id: run.id,
        user_id: user.id,
        drill_id: drillId,
        final_text: anonPayload.draftText,
        before_text: anonPayload.beforeText,
        word_count: wordCount,
        is_public: true,
      })
      .select()
      .single();

    if (subError || !submission) {
      console.error("Error creating submission:", subError);
      return NextResponse.json(
        { error: "Failed to create submission" },
        { status: 500 }
      );
    }

    // Create evaluation if present
    if (anonPayload.evaluation) {
      await adminClient
        .from("evaluations")
        .insert({
          submission_id: submission.id,
          rubric_scores: anonPayload.evaluation.scores,
          overall_summary: anonPayload.evaluation.overall_summary,
          evaluator_model: "gpt-4o-mini",
          prompt_version: "v1",
        });
    }

    return NextResponse.json({
      message: "Migration successful",
      migrated: true,
      submissionId: submission.id,
    });
  } catch (error) {
    console.error("Migration error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid data format", details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to migrate data" },
      { status: 500 }
    );
  }
}
