"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { PostWithRelations, SocialAccountSummary } from "@/lib/types";

type PostFormProps = {
  accounts: SocialAccountSummary[];
  post?: PostWithRelations;
};

function toDateInput(value?: string | null) {
  if (!value) {
    return "";
  }

  return new Date(value).toISOString().slice(0, 10);
}

function toTimeInput(value?: string | null) {
  if (!value) {
    return "";
  }

  return new Date(value).toISOString().slice(11, 16);
}

export function PostForm({ accounts, post }: PostFormProps) {
  const router = useRouter();
  const selectedAccountIds = useMemo(
    () => new Set(post?.post_targets.map((target) => target.social_account_id) ?? []),
    [post]
  );
  const firstImage = post?.media.find((item) => item.type === "image");

  const [caption, setCaption] = useState(post?.caption ?? "");
  const [date, setDate] = useState(toDateInput(post?.scheduled_at));
  const [time, setTime] = useState(toTimeInput(post?.scheduled_at));
  const [targets, setTargets] = useState<string[]>(accounts.filter((account) => selectedAccountIds.has(account.id)).map((account) => account.id));
  const [storagePath, setStoragePath] = useState(firstImage?.storage_path ?? "");
  const [publicUrl, setPublicUrl] = useState(firstImage?.public_url ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  function toggleTarget(id: string) {
    setTargets((current) => (current.includes(id) ? current.filter((target) => target !== id) : [...current, id]));
  }

  function scheduledAt() {
    if (!date || !time) {
      return undefined;
    }

    return new Date(`${date}T${time}:00`).toISOString();
  }

  async function submit(status: "draft" | "scheduled", publishNow = false) {
    setError(null);
    setLoading(publishNow ? "publish-now" : status);

    const media = storagePath
      ? [
          {
            type: "image" as const,
            storagePath,
            publicUrl: publicUrl || undefined,
            position: 0
          }
        ]
      : [];

    const response = await fetch(post ? `/api/posts/${post.id}` : "/api/posts", {
      method: post ? "PATCH" : "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        caption,
        scheduledAt: status === "draft" ? null : scheduledAt(),
        status,
        targets,
        media
      })
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      setLoading(null);
      setError(payload?.error ?? "No se pudo guardar la publicación.");
      return;
    }

    const saved = (await response.json()) as { post?: { id: string } };
    const postId = post?.id ?? saved.post?.id;

    if (publishNow && postId) {
      const publishResponse = await fetch(`/api/posts/${postId}/publish-now`, { method: "POST" });

      if (!publishResponse.ok) {
        setLoading(null);
        setError("Se guardó, pero no se pudo marcar para publicación inmediata.");
        return;
      }
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form className="space-y-6" onSubmit={(event) => event.preventDefault()}>
      <label className="block">
        <span className="text-sm font-medium text-stone-700">Caption</span>
        <textarea
          className="mt-1 min-h-36 w-full rounded-md border border-stone-300 px-3 py-2 outline-none focus:border-stone-900"
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          maxLength={2200}
        />
      </label>

      <div className="grid gap-4 md:grid-cols-[1fr_160px]">
        <label className="block">
          <span className="text-sm font-medium text-stone-700">Storage path de imagen</span>
          <input
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 outline-none focus:border-stone-900"
            placeholder="posts/post-id/image.jpg"
            value={storagePath}
            onChange={(event) => setStoragePath(event.target.value)}
          />
        </label>
        <div className="h-28 overflow-hidden rounded-md bg-stone-100">
          {publicUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" className="h-full w-full object-cover" src={publicUrl} />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-stone-400">Preview</div>
          )}
        </div>
      </div>

      <label className="block">
        <span className="text-sm font-medium text-stone-700">URL pública temporal para preview</span>
        <input
          className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 outline-none focus:border-stone-900"
          placeholder="https://..."
          value={publicUrl}
          onChange={(event) => setPublicUrl(event.target.value)}
        />
      </label>

      <fieldset>
        <legend className="text-sm font-medium text-stone-700">Cuentas / plataformas</legend>
        {accounts.length === 0 ? (
          <p className="mt-2 rounded-md border border-dashed border-stone-300 p-4 text-sm text-stone-500">
            No hay cuentas activas. Puedes insertar cuentas manualmente en `social_accounts` hasta implementar OAuth.
          </p>
        ) : (
          <div className="mt-2 grid gap-2 md:grid-cols-2">
            {accounts.map((account) => (
              <label className="flex items-center gap-3 rounded-md border border-stone-200 bg-white px-3 py-2" key={account.id}>
                <input
                  checked={targets.includes(account.id)}
                  type="checkbox"
                  onChange={() => toggleTarget(account.id)}
                />
                <span className="text-sm text-stone-800">
                  {account.name} / {account.platform === "facebook" ? "Facebook" : "Instagram"}
                </span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-stone-700">Fecha</span>
          <input
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 outline-none focus:border-stone-900"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-stone-700">Hora</span>
          <input
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 outline-none focus:border-stone-900"
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
        </label>
      </div>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      <div className="flex flex-wrap gap-3">
        <button
          className="rounded-md border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-800 disabled:opacity-60"
          type="button"
          disabled={loading !== null}
          onClick={() => submit("draft")}
        >
          {loading === "draft" ? "Guardando..." : "Guardar borrador"}
        </button>
        <button
          className="rounded-md bg-stone-950 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          type="button"
          disabled={loading !== null}
          onClick={() => submit("scheduled")}
        >
          {loading === "scheduled" ? "Programando..." : "Programar"}
        </button>
        <button
          className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          type="button"
          disabled={loading !== null}
          onClick={() => submit("scheduled", true)}
        >
          {loading === "publish-now" ? "Marcando..." : "Publicar ahora"}
        </button>
      </div>
    </form>
  );
}
