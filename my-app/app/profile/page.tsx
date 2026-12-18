import { redirect } from "next/navigation";
import { AppShell } from "../components/app-shell";
import { getSession } from "@/lib/auth/session";
import { listMyMemberships } from "@/lib/data/memberships";
import { getMyProfile } from "@/lib/data/users";
import { updateProfileFormAction } from "./actions";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ updated?: string; error?: string }> }) {
  const actor = await getSession();
  if (!actor) redirect("/login");
  const [profile, params] = await Promise.all([getMyProfile(actor), searchParams]);
  const memberships = actor.role === "MEMBER" ? await listMyMemberships(actor) : [];
  return <AppShell actor={actor}>
    <div className="mb-8"><p className="text-sm font-semibold uppercase tracking-widest text-blue-600">Account</p><h1 className="mt-1 text-3xl font-bold">Your profile</h1></div>
    {params.updated ? <p role="status" className="mb-6 rounded-md bg-emerald-50 p-4 text-emerald-800">Profile updated.</p> : null}
    {params.error ? <p role="alert" className="mb-6 rounded-md bg-red-50 p-4 text-red-800">We could not update your profile.</p> : null}
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-xl font-semibold">Personal details</h2>
        <form action={updateProfileFormAction} className="mt-5 space-y-4"><label className="grid gap-1 text-sm font-medium">Full name<input className="rounded-md border border-slate-300 px-3 py-2" name="fullName" defaultValue={profile.fullName} required maxLength={120} /></label><p className="text-sm text-slate-600">{profile.email} · {profile.role.toLowerCase()}</p><button className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700">Save changes</button></form>
      </section>
      {actor.role === "MEMBER" ? <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-xl font-semibold">Memberships</h2>{memberships.length === 0 ? <p className="mt-4 text-slate-600">No memberships found.</p> : <ul className="mt-4 divide-y divide-slate-100">{memberships.map((membership) => <li key={membership.id} className="py-3"><p className="font-medium">{membership.plan}</p><p className="text-sm text-slate-600">{membership.status} · Ends {membership.endsAt.toLocaleDateString()}</p></li>)}</ul>}</section> : null}
    </div>
  </AppShell>;
}
