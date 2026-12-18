import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const actor = await getSession();
  if (actor) redirect(actor.role === "MEMBER" ? "/bookings" : actor.role === "TRAINER" ? "/trainer" : "/admin");
  return (
    <main className="grid min-h-screen place-items-center bg-slate-950 px-6">
      <section className="w-full max-w-md rounded-xl bg-white p-8 shadow-xl">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-600">Pulse Gym</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Welcome back</h1>
        <p className="mt-2 text-slate-600">Sign in to manage your gym experience.</p>
        <div className="mt-7"><LoginForm /></div>
      </section>
    </main>
  );
}
