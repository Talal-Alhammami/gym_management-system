"use server";

import { redirect } from "next/navigation";
import { type ActionResult, runAction } from "@/lib/action-result";
import { login, logout } from "@/lib/auth/login";
import { requireSession } from "@/lib/auth/session";

type LoggedIn = { id: string; role: "ADMIN" | "TRAINER" | "MEMBER"; fullName: string };

export async function loginAction(input: unknown): Promise<ActionResult<LoggedIn>> {
  return runAction(async () => {
    const actor = await login(input);
    return { id: actor.id, role: actor.role, fullName: actor.fullName };
  });
}

export async function logoutAction(): Promise<ActionResult<null>> {
  return runAction(async () => {
    await requireSession();
    await logout();
    return null;
  });
}

/** `<form action>` variant for the login page (useActionState). Redirects on success. */
export async function loginFormAction(_prev: ActionResult<LoggedIn> | null, formData: FormData) {
  const result = await loginAction({ email: formData.get("email"), password: formData.get("password") });
  if (!result.ok) return result;
  redirect(result.data.role === "MEMBER" ? "/bookings" : result.data.role === "TRAINER" ? "/trainer" : "/admin");
}

export async function logoutFormAction(): Promise<void> {
  await logout();
  redirect("/login");
}
