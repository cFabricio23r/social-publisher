import { getAppUrl, requireServerEnv } from "@/lib/env";

export const META_OAUTH_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "instagram_basic",
  "instagram_content_publish"
];

export function getMetaGraphVersion() {
  return process.env.META_GRAPH_VERSION || "v23.0";
}

export function getMetaGraphBaseUrl() {
  return `https://graph.facebook.com/${getMetaGraphVersion()}`;
}

export function getMetaDialogUrl() {
  return `https://www.facebook.com/${getMetaGraphVersion()}/dialog/oauth`;
}

export function getMetaAppConfig() {
  const redirectUri = process.env.META_REDIRECT_URI || `${getAppUrl()}/api/meta/callback`;

  return {
    appId: requireServerEnv("META_APP_ID"),
    appSecret: requireServerEnv("META_APP_SECRET"),
    redirectUri
  };
}
