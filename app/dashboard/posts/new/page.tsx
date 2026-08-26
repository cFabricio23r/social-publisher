import { PostForm } from "@/components/posts/PostForm";
import { listActiveSocialAccounts } from "@/lib/posts";

export default async function NewPostPage() {
  const accounts = await listActiveSocialAccounts();

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <h1 className="text-2xl font-semibold text-stone-950">Nueva publicación</h1>
      <p className="mt-1 text-sm text-stone-600">Crea un borrador, programa una fecha o márcala para publicar ahora.</p>
      <section className="mt-6 rounded-lg border border-stone-200 bg-white p-6">
        <PostForm accounts={accounts} />
      </section>
    </main>
  );
}
