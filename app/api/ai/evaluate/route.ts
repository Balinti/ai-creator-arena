import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { evaluateSubmission, DrillConstraints } from "@/lib/openai";
import { checkRateLimit, getRateLimitIdentifier, RATE_LIMITS } from "@/lib/rateLimit";
import { z } from "zod";

const authedRequestSchema = z.object({
  submissionId: z.string().uuid(),
});

const anonRequestSchema = z.object({
  drillId: z.string().uuid(),
  finalText: z.string().min(1),
  beforeText: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const supabase = await createClient();
    const adminClient = createAdminClient();

    if (!adminClient) {
      return NextResponse.json({ error: "Service not configured" }, { status: 503 });
    }

    // Get user if authenticated
    const user = supabase ? (await supabase.auth.getUser()).data.user : null;

    if (user && body.submissionId && supabase) {
      // Authenticated user - evaluate existing submission
      const { submissionId } = authedRequestSchema.parse(body);

      // Get submission with drill
      const { data: submission, error: subError } = await supabase
        .from("submissions")
        .select(`
          *,
          drill:drills(*)
        `)
        .eq("id", submissionId)
        .eq("user_id", user.id)
        .single();

      if (subError || !submission) {
        return NextResponse.json(
          { error: "Submission not found" },
          { status: 404 }
        );
      }

      // Check if already evaluated
      const { data: existingEval } = await supabase
        .from("evaluations")
        .select("*")
        .eq("submission_id", submissionId)
        .single();

      if (existingEval) {
        return NextResponse.json({
          evaluation: {
            scores: existingEval.rubric_scores,
            feedback: existingEval.rubric_scores, // Assuming feedback is stored in scores
            overall_summary: existingEval.overall_summary,
          },
        });
      }

      // Evaluate
      const drill = submission.drill;
      const result = await evaluateSubmission(
        drill.prompt,
        drill.constraints as DrillConstraints,
        drill.rubric,
        submission.final_text,
        submission.before_text
      );

      // Store evaluation
      await adminClient
        .from("evaluations")
        .insert({
          submission_id: submissionId,
          rubric_scores: result.scores,
          overall_summary: result.overall_summary,
          evaluator_model: "gpt-4o-mini",
          prompt_version: "v1",
        });

      return NextResponse.json({ evaluation: result });
    } else {
      // Anonymous user
      const { drillId, finalText, beforeText } = anonRequestSchema.parse(body);

      // Apply rate limiting
      const identifier = getRateLimitIdentifier(request.headers);
      const rateLimit = checkRateLimit(`evaluate:${identifier}`, RATE_LIMITS.evaluate);

      if (!rateLimit.allowed) {
        return NextResponse.json(
          {
            error: "Rate limit exceeded. Please wait before evaluating again.",
            resetTime: rateLimit.resetTime,
          },
          { status: 429 }
        );
      }

      // Get drill
      const { data: drill, error: drillError } = await adminClient
        .from("drills")
        .select("*")
        .eq("id", drillId)
        .single();

      if (drillError || !drill) {
        return NextResponse.json({ error: "Drill not found" }, { status: 404 });
      }

      // Evaluate
      const result = await evaluateSubmission(
        drill.prompt,
        drill.constraints as DrillConstraints,
        drill.rubric,
        finalText,
        beforeText
      );

      return NextResponse.json({
        evaluation: result,
        remaining: rateLimit.remaining,
      });
    }
  } catch (error) {
    console.error("Evaluation error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to evaluate submission" },
      { status: 500 }
    );
  }
}
