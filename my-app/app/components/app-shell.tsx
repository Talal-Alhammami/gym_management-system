import Link from "next/link";
import type { Actor } from "@/lib/auth/session";
import { logoutFormAction } from "../login/actions";

const linksByRole = {
  MEMBER: [{ href: "/bookings", label: "Bookings" }, { href: "/profile", label: "Profile" }],
  TRAINER: [{ href: "/trainer", label: "Teaching" }, { href: "/profile", label: "Profile" }],
  ADMIN: [{ href: "/admin", label: "Admin" }, { href: "/trainer", label: "Classes" }, { href: "/profile", label: "Profile" }],
};

export function AppShell({ actor, children }: { actor: Actor; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-4">
          <Link href="/" className="text-lg font-bold tracking-tight text-slate-950">Pulse Gym</Link>
          <nav aria-label="Main navigation" className="flex items-center gap-4 text-sm font-medium text-slate-600">
            {linksByRole[actor.role].map((link) => <Link key={link.href} href={link.href} className="hover:text-blue-700">{link.label}</Link>)}
            <form action={logoutFormAction}><button className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100">Sign out</button></form>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-6 py-10">{children}</main>
    </div>
  );
}
