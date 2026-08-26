import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { jsonError } from "@/lib/api/errors";
import {
  exchangeCodeForUserToken,
  exchangeForLongLivedUserToken,
  listManagedPages,
  tokenExpiryFromNow
} from "@/lib/meta/client";
import { saveMetaAccounts } from "@/lib/meta/accounts";

export async function GET(request: NextRequest) {
  const auth = await requireUser();

  if (auth.response) {
    return auth.response;
  }

  const error = request.nextUrl.searchParams.get("error_description") || request.nextUrl.searchParams.get("error");

  if (error) {
    return jsonError(`Meta OAuth failed: ${error}`, 400);
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const cookieStore = await cookies();
  const expectedState = cookieStore.get("meta_oauth_state")?.value;

  cookieStore.delete("meta_oauth_state");

  if (!code || !state || !expectedState || state !== expectedState) {
    return jsonError("Invalid Meta OAuth state.", 400);
  }

  try {
    const shortLivedToken = await exchangeCodeForUserToken(code);
    const longLivedToken = await exchangeForLongLivedUserToken(shortLivedToken.access_token);
    const pages = await listManagedPages(longLivedToken.access_token);
    const savedAccounts = await saveMetaAccounts({
      userId: auth.user.id,
      pages,
      tokenExpiresAt: tokenExpiryFromNow(longLivedToken.expires_in)
    });

    const redirectUrl = new URL("/dashboard", request.nextUrl.origin);
    redirectUrl.searchParams.set("metaConnected", String(savedAccounts.length));

    return NextResponse.redirect(redirectUrl);
  } catch (callbackError) {
    return jsonError(callbackError instanceof Error ? callbackError.message : "Could not complete Meta OAuth.", 500);
  }
}
