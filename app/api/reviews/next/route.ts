import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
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

    // Get active drill
    const now = new Date().toISOString();
    const { data: activeDrill } = await supabase
      .from("drills")
      .select("id, title")
      .eq("status", "active")
      .lte("starts_at", now)
      .gte("ends_at", now)
      .single();

    if (!activeDrill) {
      // Try getting any active drill
      const { data: anyDrill } = await supabase
        .from("drills")
        .select("id, title")
        .eq("status", "active")
        .limit(1)
        .single();

      if (!anyDrill) {
        return NextResponse.json({ none: true });
      }
    }

    const drillId = activeDrill?.id;

    // Get submissions that:
    // 1. Belong to the active drill
    // 2. Are not from the current user
    // 3. Have not been reviewed by the current user
    // 4. Are public
    const { data: submissions, error } = await supabase
      .from("submissions")
      .select(`
        id,
        final_text,
        drill:drills(title)
      `)
      .eq("drill_id", drillId)
      .eq("is_public", true)
      .neq("user_id", user.id)
      .limit(20);

    if (error) {
      console.error("Error fetching submissions:", error);
      return NextResponse.json(
        { error: "Failed to fetch submissions" },
        { status: 500 }
      );
    }

    if (!submissions || submissions.length === 0) {
      return NextResponse.json({ none: true });
    }

    // Filter out submissions already reviewed by this user
    const { data: existingReviews } = await supabase
      .from("reviews")
      .select("submission_id")
      .eq("reviewer_user_id", user.id);

    const reviewedIds = new Set(existingReviews?.map((r) => r.submission_id) || []);
    const availableSubmissions = submissions.filter(
      (s) => !reviewedIds.has(s.id)
    );

    if (availableSubmissions.length === 0) {
      return NextResponse.json({ none: true });
    }

    // Return a random submission from available ones
    const randomIndex = Math.floor(Math.random() * availableSubmissions.length);
    const submission = availableSubmissions[randomIndex];

    // drill is returned as an array from the join, get first element
    const drillData = Array.isArray(submission.drill) ? submission.drill[0] : submission.drill;

    return NextResponse.json({
      submission: {
        id: submission.id,
        final_text: submission.final_text,
        drill_title: drillData?.title || "Writing Drill",
      },
    });
  } catch (error) {
    console.error("Error getting next review:", error);
    return NextResponse.json(
      { error: "Failed to get submission for review" },
      { status: 500 }
    );
  }
}
