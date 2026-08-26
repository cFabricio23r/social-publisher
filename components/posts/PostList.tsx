import Link from "next/link";
import { getAppTimezone } from "@/lib/env";
import type { PostWithRelations } from "@/lib/types";
import { PostActions } from "@/components/posts/PostActions";

type PostListProps = {
  title: string;
  posts: PostWithRelations[];
  empty: string;
};

const statusLabels: Record<PostWithRelations["status"], string> = {
  draft: "Borrador",
  scheduled: "Programado",
  processing: "Procesando",
  published: "Publicado",
  partial: "Parcial",
  failed: "Fallido",
  cancelled: "Cancelado"
};

function formatDate(value: string | null) {
  if (!value) {
    return "Sin fecha";
  }

  return new Intl.DateTimeFormat("es-SV", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: getAppTimezone()
  }).format(new Date(value));
}

export function PostList({ title, posts, empty }: PostListProps) {
  return (
    <section className="py-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-stone-950">{title}</h2>
        <span className="text-sm text-stone-500">{posts.length}</span>
      </div>
      {posts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-500">
          {empty}
        </div>
      ) : (
        <div className="divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200 bg-white">
          {posts.map((post) => {
            const image = post.media.find((item) => item.type === "image");
            const platforms = post.post_targets
              .map((target) => target.social_accounts?.name ?? target.platform)
              .join(", ");
            const failedTargets = post.post_targets.filter((target) => target.status === "failed");
            const canEdit = !["processing", "published"].includes(post.status);

            return (
              <article className="grid gap-4 p-4 md:grid-cols-[72px_1fr_auto]" key={post.id}>
                <div className="h-[72px] w-[72px] overflow-hidden rounded-md bg-stone-100">
                  {image?.public_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img alt="" className="h-full w-full object-cover" src={image.public_url} />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-stone-400">
                      Imagen
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-medium text-stone-950">
                    {post.caption || "Sin caption"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-stone-500">
                    <span>{formatDate(post.scheduled_at)}</span>
                    <span>{platforms || "Sin plataformas"}</span>
                    <span className="font-medium text-stone-800">{statusLabels[post.status]}</span>
                  </div>
                  {failedTargets.length > 0 ? (
                    <p className="mt-2 text-xs text-red-700">
                      {failedTargets
                        .map((target) => `${target.social_accounts?.name ?? target.platform}: ${target.error_message ?? "Falló"}`)
                        .join(" | ")}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-col items-start gap-2 md:items-end">
                  {canEdit ? (
                    <Link
                      className="rounded-md border border-stone-300 px-3 py-2 text-xs font-medium text-stone-800"
                      href={`/dashboard/posts/${post.id}`}
                    >
                      Editar
                    </Link>
                  ) : null}
                  <PostActions
                    postId={post.id}
                    canCancel={["draft", "scheduled", "failed", "partial"].includes(post.status)}
                    canPublishNow={["draft", "scheduled", "failed", "partial"].includes(post.status)}
                    canRetry={["failed", "partial"].includes(post.status)}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
