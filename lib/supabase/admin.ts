import { createClient } from "@supabase/supabase-js";
import { getPublicEnv, requireServerEnv } from "@/lib/env";

export function createSupabaseAdminClient() {
  const { supabaseUrl } = getPublicEnv();

  if (!supabaseUrl) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL.");
  }

  return createClient(supabaseUrl, requireServerEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}
