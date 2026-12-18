import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export default async function Home() {
  const actor = await getSession();
  if (actor) redirect(actor.role === "MEMBER" ? "/bookings" : actor.role === "TRAINER" ? "/trainer" : "/admin");

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-24 text-white">
      <section className="mx-auto max-w-3xl">
        <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-blue-300">Pulse Gym</p>
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">Your gym, in sync.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">Book training sessions, manage memberships, and keep attendance accurate in one place.</p>
        <Link href="/login" className="mt-10 inline-flex rounded-md bg-blue-500 px-5 py-3 font-semibold text-white hover:bg-blue-400">Sign in to your account</Link>
      </section>
    </main>
  );
}
