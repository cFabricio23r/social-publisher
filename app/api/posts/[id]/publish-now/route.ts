import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { jsonError } from "@/lib/api/errors";
import { canEditPost } from "@/lib/domain/status";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const auth = await requireUser();

  if (auth.response) {
    return auth.response;
  }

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

  if (!canEditPost(post.status)) {
    return jsonError("Published or processing posts cannot be published now.", 409);
  }

  const now = new Date().toISOString();
  const { error: postError } = await supabase
    .from("posts")
    .update({ scheduled_at: now, status: "scheduled" })
    .eq("id", id);

  if (postError) {
    return jsonError(postError.message, 500);
  }

  const { error: targetError } = await supabase
    .from("post_targets")
    .update({ status: "pending", error_message: null })
    .eq("post_id", id)
    .in("status", ["pending", "failed", "cancelled"]);

  if (targetError) {
    return jsonError(targetError.message, 500);
  }

  return NextResponse.json({ ok: true, scheduledAt: now });
}
