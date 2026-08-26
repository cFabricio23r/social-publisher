import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function LoginPage() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (data.user) {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-6">
      <section className="w-full rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-stone-500">Social Publisher</p>
        <h1 className="mt-2 text-2xl font-semibold text-stone-950">Entrar</h1>
        <p className="mt-2 text-sm text-stone-600">
          Aplicación privada. Usa el usuario creado en Supabase Auth.
        </p>
        <LoginForm />
      </section>
    </main>
  );
}
