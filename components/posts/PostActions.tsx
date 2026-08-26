"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type PostActionsProps = {
  postId: string;
  canPublishNow?: boolean;
  canCancel?: boolean;
  canRetry?: boolean;
};

export function PostActions({ postId, canPublishNow, canCancel, canRetry }: PostActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(action: "cancel" | "publish-now" | "retry") {
    setLoading(action);
    setError(null);

    const response = await fetch(`/api/posts/${postId}/${action}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: action === "retry" ? JSON.stringify({}) : undefined
    });

    setLoading(null);

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(payload?.error ?? "No se pudo completar la acción.");
      return;
    }

    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canPublishNow ? (
        <button
          className="rounded-md border border-stone-300 px-3 py-2 text-xs font-medium text-stone-800 disabled:opacity-60"
          type="button"
          disabled={loading !== null}
          onClick={() => run("publish-now")}
        >
          {loading === "publish-now" ? "..." : "Publicar ahora"}
        </button>
      ) : null}
      {canCancel ? (
        <button
          className="rounded-md border border-red-200 px-3 py-2 text-xs font-medium text-red-700 disabled:opacity-60"
          type="button"
          disabled={loading !== null}
          onClick={() => run("cancel")}
        >
          {loading === "cancel" ? "..." : "Cancelar"}
        </button>
      ) : null}
      {canRetry ? (
        <button
          className="rounded-md bg-stone-950 px-3 py-2 text-xs font-medium text-white disabled:opacity-60"
          type="button"
          disabled={loading !== null}
          onClick={() => run("retry")}
        >
          {loading === "retry" ? "..." : "Retry"}
        </button>
      ) : null}
      {error ? <p className="basis-full text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
