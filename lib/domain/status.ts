export type PostStatus =
  | "draft"
  | "scheduled"
  | "processing"
  | "published"
  | "partial"
  | "failed"
  | "cancelled";

export type TargetStatus = "pending" | "processing" | "published" | "failed" | "cancelled";

export type TargetState = {
  status: TargetStatus;
};

export function derivePostStatus(targets: TargetState[], fallback: PostStatus = "draft"): PostStatus {
  if (targets.length === 0) {
    return fallback;
  }

  const total = targets.length;
  const published = targets.filter((target) => target.status === "published").length;
  const failed = targets.filter((target) => target.status === "failed").length;
  const cancelled = targets.filter((target) => target.status === "cancelled").length;
  const active = targets.filter((target) => target.status === "pending" || target.status === "processing").length;

  if (cancelled === total) {
    return "cancelled";
  }

  if (published === total) {
    return "published";
  }

  if (failed === total) {
    return "failed";
  }

  if (published > 0 && failed > 0 && active === 0) {
    return "partial";
  }

  if (active > 0) {
    return "processing";
  }

  return "failed";
}

export function canEditPost(status: PostStatus) {
  return !["processing", "published"].includes(status);
}

export function canRetryTarget(status: TargetStatus) {
  return status === "failed";
}

export function prepareTargetsForRetry<T extends { id: string; status: TargetStatus; attempts: number }>(
  targets: T[],
  selectedIds?: string[]
) {
  const selected = new Set(selectedIds);

  return targets.map((target) => {
    const requested = selectedIds ? selected.has(target.id) : true;

    if (!requested || !canRetryTarget(target.status)) {
      return target;
    }

    return {
      ...target,
      status: "pending" as const
    };
  });
}
