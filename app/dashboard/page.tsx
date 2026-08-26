import Link from "next/link";
import { PostList } from "@/components/posts/PostList";
import { listPostsForUser } from "@/lib/posts";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  const posts = data.user ? await listPostsForUser(data.user.id) : [];

  const upcoming = posts.filter((post) => ["draft", "scheduled", "processing"].includes(post.status));
  const published = posts.filter((post) => post.status === "published");
  const failed = posts.filter((post) => ["failed", "partial"].includes(post.status));

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <div className="mb-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-stone-950">Publicaciones</h1>
            <p className="mt-1 text-sm text-stone-600">
              Programa, edita, cancela y reintenta publicaciones por plataforma.
            </p>
          </div>
          <Link
            className="inline-flex w-fit items-center rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
            href="/api/meta/connect"
          >
            Conectar Meta
          </Link>
        </div>
      </div>
      <PostList title="Próximas publicaciones" posts={upcoming} empty="No hay publicaciones próximas." />
      <PostList title="Fallidas o parciales" posts={failed} empty="No hay publicaciones fallidas." />
      <PostList title="Publicadas" posts={published} empty="Aún no hay publicaciones publicadas." />
    </main>
  );
}
