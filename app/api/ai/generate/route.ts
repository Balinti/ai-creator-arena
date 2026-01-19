import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateText, DrillConstraints } from "@/lib/openai";
import { checkRateLimit, getRateLimitIdentifier, RATE_LIMITS } from "@/lib/rateLimit";
import { z } from "zod";

const requestSchema = z.object({
  drillId: z.string().uuid(),
  runId: z.string().uuid().optional(),
  anonRunId: z.string().optional(),
  userTextContext: z.string().optional(),
  instruction: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { drillId, runId, anonRunId, userTextContext, instruction } = requestSchema.parse(body);

    const supabase = await createClient();
    const adminClient = createAdminClient();

    if (!adminClient) {
      return NextResponse.json({ error: "Service not configured" }, { status: 503 });
    }

    // Get user if authenticated
    const user = supabase ? (await supabase.auth.getUser()).data.user : null;

    // Get drill
    const { data: drill, error: drillError } = await adminClient
      .from("drills")
      .select("*")
      .eq("id", drillId)
      .single();

    if (drillError || !drill) {
      return NextResponse.json({ error: "Drill not found" }, { status: 404 });
    }

    if (user && runId && supabase) {
      // Authenticated user - check run budget
      const { data: run, error: runError } = await supabase
        .from("runs")
        .select("*")
        .eq("id", runId)
        .eq("user_id", user.id)
        .eq("status", "active")
        .single();

      if (runError || !run) {
        return NextResponse.json({ error: "Run not found or expired" }, { status: 404 });
      }

      if (run.gen_used >= run.gen_budget) {
        return NextResponse.json(
          { error: "Generation limit reached for this run" },
          { status: 429 }
        );
      }

      // Generate text
      const result = await generateText(
        drill.prompt,
        drill.constraints as DrillConstraints,
        userTextContext,
        instruction
      );

      // Update run and store generation
      await supabase
        .from("runs")
        .update({ gen_used: run.gen_used + 1 })
        .eq("id", runId);

      await supabase
        .from("generations")
        .insert({
          run_id: runId,
          user_id: user.id,
          input_prompt: instruction || userTextContext || drill.prompt,
          model: result.model,
          params: result.params,
          output_text: result.text,
          output_hash: result.hash,
        });

      return NextResponse.json({
        text: result.text,
        model: result.model,
        genUsed: run.gen_used + 1,
        genBudget: run.gen_budget,
      });
    } else {
      // Anonymous user - apply rate limiting
      const identifier = getRateLimitIdentifier(request.headers);
      const rateLimitKey = `generate:${identifier}:${anonRunId || "none"}`;
      const rateLimit = checkRateLimit(rateLimitKey, RATE_LIMITS.generate);

      if (!rateLimit.allowed) {
        return NextResponse.json(
          {
            error: "Rate limit exceeded. Please wait before generating again.",
            resetTime: rateLimit.resetTime,
          },
          { status: 429 }
        );
      }

      // Generate text
      const result = await generateText(
        drill.prompt,
        drill.constraints as DrillConstraints,
        userTextContext,
        instruction
      );

      return NextResponse.json({
        text: result.text,
        model: result.model,
        remaining: rateLimit.remaining,
      });
    }
  } catch (error) {
    console.error("Generation error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to generate text" },
      { status: 500 }
    );
  }
}
