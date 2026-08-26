import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PostWithRelations, SocialAccountSummary } from "@/lib/types";

const postSelect = `
  *,
  media (*),
  post_targets (
    *,
    social_accounts (id, name, platform, active)
  )
`;

export async function listPostsForUser(userId: string) {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("posts")
    .select(postSelect)
    .eq("created_by", userId)
    .order("scheduled_at", { ascending: true, nullsFirst: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as PostWithRelations[];
}

export async function getPostForUser(userId: string, postId: string) {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("posts")
    .select(postSelect)
    .eq("id", postId)
    .eq("created_by", userId)
    .single();

  if (error) {
    return null;
  }

  return data as PostWithRelations;
}

export async function listActiveSocialAccounts() {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("social_accounts")
    .select("id,name,platform,active")
    .eq("active", true)
    .order("name", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as SocialAccountSummary[];
}
