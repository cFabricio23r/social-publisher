import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { MetaPageAccount } from "@/lib/meta/client";

type SavedAccount = {
  id: string;
  name: string;
  platform: "facebook" | "instagram";
};

async function upsertFacebookAccount(input: {
  userId: string;
  page: MetaPageAccount;
  tokenExpiresAt: string | null;
}) {
  const supabase = createSupabaseAdminClient();
  const { data: existing, error: findError } = await supabase
    .from("social_accounts")
    .select("id")
    .eq("platform", "facebook")
    .eq("facebook_page_id", input.page.id)
    .maybeSingle();

  if (findError) {
    throw new Error(findError.message);
  }

  const values = {
    name: input.page.name,
    platform: "facebook" as const,
    facebook_page_id: input.page.id,
    instagram_account_id: null,
    access_token: input.page.access_token,
    token_expires_at: input.tokenExpiresAt,
    active: true,
    created_by: input.userId
  };

  if (existing) {
    const { data, error } = await supabase
      .from("social_accounts")
      .update(values)
      .eq("id", existing.id)
      .select("id,name,platform")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data as SavedAccount;
  }

  const { data, error } = await supabase.from("social_accounts").insert(values).select("id,name,platform").single();

  if (error) {
    throw new Error(error.message);
  }

  return data as SavedAccount;
}

async function upsertInstagramAccount(input: {
  userId: string;
  page: MetaPageAccount;
  tokenExpiresAt: string | null;
}) {
  if (!input.page.instagram_business_account) {
    return null;
  }

  const instagramAccount = input.page.instagram_business_account;
  const supabase = createSupabaseAdminClient();
  const { data: existing, error: findError } = await supabase
    .from("social_accounts")
    .select("id")
    .eq("platform", "instagram")
    .eq("instagram_account_id", instagramAccount.id)
    .maybeSingle();

  if (findError) {
    throw new Error(findError.message);
  }

  const values = {
    name: instagramAccount.username ? `${input.page.name} (${instagramAccount.username})` : input.page.name,
    platform: "instagram" as const,
    facebook_page_id: input.page.id,
    instagram_account_id: instagramAccount.id,
    access_token: input.page.access_token,
    token_expires_at: input.tokenExpiresAt,
    active: true,
    created_by: input.userId
  };

  if (existing) {
    const { data, error } = await supabase
      .from("social_accounts")
      .update(values)
      .eq("id", existing.id)
      .select("id,name,platform")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data as SavedAccount;
  }

  const { data, error } = await supabase.from("social_accounts").insert(values).select("id,name,platform").single();

  if (error) {
    throw new Error(error.message);
  }

  return data as SavedAccount;
}

export async function saveMetaAccounts(input: {
  userId: string;
  pages: MetaPageAccount[];
  tokenExpiresAt: string | null;
}) {
  const saved: SavedAccount[] = [];

  for (const page of input.pages) {
    saved.push(await upsertFacebookAccount({ userId: input.userId, page, tokenExpiresAt: input.tokenExpiresAt }));

    const instagram = await upsertInstagramAccount({
      userId: input.userId,
      page,
      tokenExpiresAt: input.tokenExpiresAt
    });

    if (instagram) {
      saved.push(instagram);
    }
  }

  return saved;
}
