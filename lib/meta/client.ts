import { getMetaAppConfig, getMetaGraphBaseUrl } from "@/lib/meta/config";

type MetaTokenResponse = {
  access_token: string;
  token_type?: string;
  expires_in?: number;
};

type MetaErrorResponse = {
  error?: {
    message?: string;
    type?: string;
    code?: number;
    error_subcode?: number;
    fbtrace_id?: string;
  };
};

export type MetaPageAccount = {
  id: string;
  name: string;
  access_token: string;
  tasks?: string[];
  instagram_business_account?: {
    id: string;
    username?: string;
  };
};

async function readMetaJson<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T & MetaErrorResponse;

  if (!response.ok || payload.error) {
    throw new Error(payload.error?.message || `Meta API request failed with ${response.status}.`);
  }

  return payload;
}

export async function exchangeCodeForUserToken(code: string) {
  const { appId, appSecret, redirectUri } = getMetaAppConfig();
  const url = new URL(`${getMetaGraphBaseUrl()}/oauth/access_token`);
  url.searchParams.set("client_id", appId);
  url.searchParams.set("client_secret", appSecret);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("code", code);

  const response = await fetch(url);
  return readMetaJson<MetaTokenResponse>(response);
}

export async function exchangeForLongLivedUserToken(shortLivedToken: string) {
  const { appId, appSecret } = getMetaAppConfig();
  const url = new URL(`${getMetaGraphBaseUrl()}/oauth/access_token`);
  url.searchParams.set("grant_type", "fb_exchange_token");
  url.searchParams.set("client_id", appId);
  url.searchParams.set("client_secret", appSecret);
  url.searchParams.set("fb_exchange_token", shortLivedToken);

  const response = await fetch(url);
  return readMetaJson<MetaTokenResponse>(response);
}

export async function listManagedPages(userAccessToken: string) {
  const url = new URL(`${getMetaGraphBaseUrl()}/me/accounts`);
  url.searchParams.set("fields", "id,name,access_token,tasks,instagram_business_account{id,username}");
  url.searchParams.set("access_token", userAccessToken);

  const response = await fetch(url);
  const payload = await readMetaJson<{ data?: MetaPageAccount[] }>(response);

  return payload.data ?? [];
}

export function tokenExpiryFromNow(expiresInSeconds?: number) {
  if (!expiresInSeconds) {
    return null;
  }

  return new Date(Date.now() + expiresInSeconds * 1000).toISOString();
}
