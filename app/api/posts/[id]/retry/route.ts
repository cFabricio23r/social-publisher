import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { requireUser } from "@/lib/api/auth";
import { jsonError, validationError } from "@/lib/api/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { retryPostSchema } from "@/lib/validation/posts";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const auth = await requireUser();

  if (auth.response) {
    return auth.response;
  }

  try {
    const payload = retryPostSchema.parse(await request.json().catch(() => ({})));
    const supabase = createSupabaseAdminClient();

    const { data: post, error } = await supabase
      .from("posts")
      .select("id,status")
      .eq("id", id)
      .eq("created_by", auth.user.id)
      .single();

    if (error || !post) {
      return jsonError("Post not found.", 404);
    }

    let query = supabase
      .from("post_targets")
      .update({ status: "pending", error_message: null })
      .eq("post_id", id)
      .eq("status", "failed");

    if (payload.targetIds?.length) {
      query = query.in("id", payload.targetIds);
    }

    const { data: targets, error: targetError } = await query.select("id");

    if (targetError) {
      return jsonError(targetError.message, 500);
    }

    if (!targets || targets.length === 0) {
      return jsonError("No failed targets matched the retry request.", 422);
    }

    const now = new Date().toISOString();
    const { error: postError } = await supabase
      .from("posts")
      .update({ status: "scheduled", scheduled_at: now })
      .eq("id", id);

    if (postError) {
      return jsonError(postError.message, 500);
    }

    return NextResponse.json({ ok: true, retriedTargetIds: targets.map((target) => target.id) });
  } catch (error) {
    if (error instanceof ZodError) {
      return validationError(error);
    }

    return jsonError("Could not retry post.", 500);
  }
}
