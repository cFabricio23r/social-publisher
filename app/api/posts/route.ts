import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { requireUser } from "@/lib/api/auth";
import { jsonError, validationError } from "@/lib/api/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createPostSchema, listPostsQuerySchema } from "@/lib/validation/posts";

export async function GET(request: NextRequest) {
  const auth = await requireUser();

  if (auth.response) {
    return auth.response;
  }

  const parsed = listPostsQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const supabase = createSupabaseAdminClient();
  let query = supabase
    .from("posts")
    .select(`
      *,
      media (*),
      post_targets (
        *,
        social_accounts (id, name, platform, active)
      )
    `)
    .eq("created_by", auth.user.id)
    .order("scheduled_at", { ascending: true, nullsFirst: false });

  if (parsed.data.status) {
    query = query.eq("status", parsed.data.status);
  }

  if (parsed.data.from) {
    query = query.gte("scheduled_at", parsed.data.from);
  }

  if (parsed.data.to) {
    query = query.lte("scheduled_at", parsed.data.to);
  }

  const { data, error } = await query;

  if (error) {
    return jsonError(error.message, 500);
  }

  return NextResponse.json({ posts: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireUser();

  if (auth.response) {
    return auth.response;
  }

  try {
    const payload = createPostSchema.parse(await request.json());
    const supabase = createSupabaseAdminClient();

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

    const { data: post, error: postError } = await supabase
      .from("posts")
      .insert({
        caption: payload.caption,
        scheduled_at: payload.scheduledAt ?? null,
        status: payload.status,
        created_by: auth.user.id
      })
      .select()
      .single();

    if (postError || !post) {
      return jsonError(postError?.message ?? "Could not create post.", 500);
    }

    if (accounts && accounts.length > 0) {
      const { error: targetsError } = await supabase.from("post_targets").insert(
        accounts.map((account) => ({
          post_id: post.id,
          social_account_id: account.id,
          platform: account.platform,
          status: payload.status === "draft" ? "pending" : "pending"
        }))
      );

      if (targetsError) {
        return jsonError(targetsError.message, 500);
      }
    }

    if (payload.media.length > 0) {
      const { error: mediaError } = await supabase.from("media").insert(
        payload.media.map((item) => ({
          post_id: post.id,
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

    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return validationError(error);
    }

    return jsonError("Could not create post.", 500);
  }
}
