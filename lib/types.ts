export type Platform = "facebook" | "instagram";

export type SocialAccountSummary = {
  id: string;
  name: string;
  platform: Platform;
  active: boolean;
};

export type MediaItem = {
  id: string;
  post_id: string;
  type: "image" | "video" | "reel" | "carousel";
  storage_path: string;
  public_url: string | null;
  position: number;
};

export type PostTarget = {
  id: string;
  post_id: string;
  social_account_id: string;
  platform: Platform;
  status: "pending" | "processing" | "published" | "failed" | "cancelled";
  external_post_id: string | null;
  published_at: string | null;
  error_message: string | null;
  attempts: number;
  social_accounts?: SocialAccountSummary | null;
};

export type PostWithRelations = {
  id: string;
  caption: string;
  scheduled_at: string | null;
  status: "draft" | "scheduled" | "processing" | "published" | "partial" | "failed" | "cancelled";
  created_by: string;
  created_at: string;
  updated_at: string;
  media: MediaItem[];
  post_targets: PostTarget[];
};
