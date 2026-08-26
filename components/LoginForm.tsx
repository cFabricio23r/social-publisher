"use client";

import { useActionState } from "react";
import { useState } from "react";
import { signIn } from "@/app/login/actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, { error: null });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <form className="mt-6 space-y-4" action={formAction}>
      <label className="block">
        <span className="text-sm font-medium text-stone-700">Email</span>
        <input
          className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 outline-none focus:border-stone-900"
          type="email"
          name="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-stone-700">Password</span>
        <input
          className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 outline-none focus:border-stone-900"
          type="password"
          name="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>
      {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
      <button
        className="w-full rounded-md bg-stone-950 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        type="submit"
        disabled={pending}
      >
        {pending ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
