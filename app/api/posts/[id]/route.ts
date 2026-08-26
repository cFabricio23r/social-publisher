import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { requireUser } from "@/lib/api/auth";
import { jsonError, validationError } from "@/lib/api/errors";
import { canEditPost } from "@/lib/domain/status";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { updatePostSchema } from "@/lib/validation/posts";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const auth = await requireUser();

  if (auth.response) {
    return auth.response;
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("posts")
    .select(`
      *,
      media (*),
      post_targets (
        *,
        social_accounts (id, name, platform, active)
      )
    `)
    .eq("id", id)
    .eq("created_by", auth.user.id)
    .single();

  if (error) {
    return jsonError("Post not found.", 404);
  }

  return NextResponse.json({ post: data });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const auth = await requireUser();

  if (auth.response) {
    return auth.response;
  }

  try {
    const payload = updatePostSchema.parse(await request.json());
    const supabase = createSupabaseAdminClient();

    const { data: existing, error: existingError } = await supabase
      .from("posts")
      .select("id,status,created_by")
      .eq("id", id)
      .eq("created_by", auth.user.id)
      .single();

    if (existingError || !existing) {
      return jsonError("Post not found.", 404);
    }

    if (!canEditPost(existing.status)) {
      return jsonError("Published or processing posts cannot be edited.", 409);
    }

    const updates: Record<string, string | null> = {};

    if (payload.caption !== undefined) {
      updates.caption = payload.caption;
    }

    if (payload.scheduledAt !== undefined) {
      updates.scheduled_at = payload.scheduledAt;
    }

    if (payload.status !== undefined) {
      updates.status = payload.status;
    }

    if (Object.keys(updates).length > 0) {
      const { error: updateError } = await supabase.from("posts").update(updates).eq("id", id);

      if (updateError) {
        return jsonError(updateError.message, 500);
      }
    }

    if (payload.targets) {
      const { data: accounts, error: accountsError } = await supabase
        .from("social_accounts")
        .select("id,platform,active")
        .in("id", payload.targets)
        .eq("active", true);

      if (accountsError) {
        return jsonError(accountsError.message, 500);
      }

      if ((accounts ?? []).length !== payload.targets.length) {
        return jsonError("One or more selected social accounts are invalid.", 422);
      }

      await supabase.from("post_targets").delete().eq("post_id", id);

      if (accounts && accounts.length > 0) {
        const { error: targetError } = await supabase.from("post_targets").insert(
          accounts.map((account) => ({
            post_id: id,
            social_account_id: account.id,
            platform: account.platform,
            status: "pending"
          }))
        );

        if (targetError) {
          return jsonError(targetError.message, 500);
        }
      }
    }

    if (payload.media) {
      await supabase.from("media").delete().eq("post_id", id);

      if (payload.media.length > 0) {
        const { error: mediaError } = await supabase.from("media").insert(
          payload.media.map((item) => ({
            post_id: id,
            type: item.type,
            storage_path: item.storagePath,
            public_url: item.publicUrl ?? null,
            position: item.position
          }))
        );

        if (mediaError) {
          return jsonError(mediaError.message, 500);
        }
      }
    }

    const { data: post } = await supabase
      .from("posts")
      .select(`
        *,
        media (*),
        post_targets (
          *,
          social_accounts (id, name, platform, active)
        )
      `)
      .eq("id", id)
      .single();

    return NextResponse.json({ post });
  } catch (error) {
    if (error instanceof ZodError) {
      return validationError(error);
    }

    return jsonError("Could not update post.", 500);
  }
}
