"use client";

import { useActionState } from "react";
import { loginFormAction } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginFormAction, null);
  return (
    <form action={formAction}>
      <label>
        Email <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Password <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      {state && !state.ok ? <p role="alert">{state.error}</p> : null}
    </form>
  );
}
