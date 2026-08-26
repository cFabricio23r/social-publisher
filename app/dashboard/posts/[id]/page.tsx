import { notFound } from "next/navigation";
import { PostForm } from "@/components/posts/PostForm";
import { getPostForUser, listActiveSocialAccounts } from "@/lib/posts";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type EditPostPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditPostPage({ params }: EditPostPageProps) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    notFound();
  }

  const [post, accounts] = await Promise.all([getPostForUser(data.user.id, id), listActiveSocialAccounts()]);

  if (!post) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <h1 className="text-2xl font-semibold text-stone-950">Editar publicación</h1>
      <p className="mt-1 text-sm text-stone-600">Solo se puede editar antes de publicarse o procesarse.</p>
      <section className="mt-6 rounded-lg border border-stone-200 bg-white p-6">
        <PostForm accounts={accounts} post={post} />
      </section>
    </main>
  );
}
