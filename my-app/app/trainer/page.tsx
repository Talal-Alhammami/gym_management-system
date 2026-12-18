import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "../components/app-shell";
import { getSession } from "@/lib/auth/session";
import { getClassRoster } from "@/lib/data/bookings";
import { listTeachingClasses } from "@/lib/data/classes";
import { markAttendanceFormAction } from "./actions";

export default async function TrainerPage({ searchParams }: { searchParams: Promise<{ classId?: string; updated?: string; error?: string }> }) {
  const actor = await getSession();
  if (!actor) redirect("/login");
  if (actor.role !== "TRAINER" && actor.role !== "ADMIN") redirect("/");
  const [classes, params] = await Promise.all([listTeachingClasses(actor), searchParams]);
  const selected = params.classId && classes.find((item) => item.id === params.classId);
  const roster = selected ? await getClassRoster(actor, { classId: selected.id }) : [];
  return <AppShell actor={actor}>
    <div className="mb-8"><p className="text-sm font-semibold uppercase tracking-widest text-blue-600">Trainer dashboard</p><h1 className="mt-1 text-3xl font-bold">Teaching schedule</h1></div>
    {params.updated ? <p role="status" className="mb-5 rounded-md bg-emerald-50 p-4 text-emerald-800">Attendance recorded.</p> : null}{params.error ? <p role="alert" className="mb-5 rounded-md bg-red-50 p-4 text-red-800">That attendance update could not be saved.</p> : null}
    {classes.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-600">No classes are assigned to you.</p> : <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]"><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold">Classes</h2><ul className="mt-3 divide-y divide-slate-100">{classes.map((item) => <li key={item.id} className="py-3"><Link href={`/trainer?classId=${item.id}`} className="block hover:text-blue-700"><p className="font-medium">{item.title}</p><p className="text-sm text-slate-600">{item.startsAt.toLocaleString()}</p></Link></li>)}</ul></section><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold">{selected ? `${selected.title} roster` : "Select a class"}</h2>{selected && (roster.length === 0 ? <p className="mt-4 text-slate-600">No bookings yet.</p> : <ul className="mt-4 divide-y divide-slate-100">{roster.map((entry) => <li key={entry.bookingId} className="flex items-center justify-between gap-4 py-3"><span><span className="font-medium">{entry.memberName}</span><span className="ml-2 text-sm text-slate-600">{entry.status}</span></span>{entry.status === "BOOKED" ? <form action={markAttendanceFormAction}><input type="hidden" name="classId" value={selected.id} /><input type="hidden" name="bookingId" value={entry.bookingId} /><button className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white">Mark attended</button></form> : null}</li>)}</ul>)}</section></div>}
  </AppShell>;
}
