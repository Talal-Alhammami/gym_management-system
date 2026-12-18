"use client";

import { useActionState } from "react";
import { loginFormAction } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginFormAction, null);
  return (
    <form action={formAction} className="space-y-4">
      <label className="grid gap-1 text-sm font-medium text-slate-700">
        Email <input className="rounded-md border border-slate-300 px-3 py-2" name="email" type="email" autoComplete="username" required />
      </label>
      <label className="grid gap-1 text-sm font-medium text-slate-700">
        Password <input className="rounded-md border border-slate-300 px-3 py-2" name="password" type="password" autoComplete="current-password" required />
      </label>
      <button className="w-full rounded-md bg-blue-600 px-4 py-2.5 font-semibold text-white disabled:opacity-60" type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      {state && !state.ok ? <p role="alert">{state.error}</p> : null}
    </form>
  );
}
