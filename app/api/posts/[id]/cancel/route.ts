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
    return jsonError("Published or processing posts cannot be cancelled.", 409);
  }

  const { error: postError } = await supabase.from("posts").update({ status: "cancelled" }).eq("id", id);

  if (postError) {
    return jsonError(postError.message, 500);
  }

  const { error: targetsError } = await supabase
    .from("post_targets")
    .update({ status: "cancelled" })
    .eq("post_id", id)
    .in("status", ["pending", "failed"]);

  if (targetsError) {
    return jsonError(targetsError.message, 500);
  }

  return NextResponse.json({ ok: true });
}
