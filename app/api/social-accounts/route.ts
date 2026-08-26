import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await requireUser();

  if (auth.response) {
    return auth.response;
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("social_accounts")
    .select("id,name,platform,active")
    .eq("active", true)
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ accounts: data ?? [] });
}
