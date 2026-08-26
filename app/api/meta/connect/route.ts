import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { jsonError } from "@/lib/api/errors";
import { getMetaAppConfig, getMetaDialogUrl, META_OAUTH_SCOPES } from "@/lib/meta/config";

export async function GET() {
  const auth = await requireUser();

  if (auth.response) {
    return auth.response;
  }

  try {
    const { appId, redirectUri } = getMetaAppConfig();
    const state = crypto.randomUUID();
    const cookieStore = await cookies();

    cookieStore.set("meta_oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 10,
      path: "/"
    });

    const url = new URL(getMetaDialogUrl());
    url.searchParams.set("client_id", appId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("state", state);
    url.searchParams.set("scope", META_OAUTH_SCOPES.join(","));
    url.searchParams.set("response_type", "code");

    return NextResponse.redirect(url);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not start Meta OAuth.", 500);
  }
}
