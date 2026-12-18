import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { listMyBookings } from "@/lib/data/bookings";
import { listUpcomingClasses } from "@/lib/data/classes";
import { bookClassFormAction, cancelBookingFormAction } from "./actions";
import { AppShell } from "../components/app-shell";

const ERROR_MESSAGES: Record<string, string> = {
  CLASS_FULL: "That class is full.",
  ALREADY_BOOKED: "You already booked that class.",
  CLASS_STARTED: "That class has already started.",
  MEMBERSHIP_REQUIRED: "You need an active membership to book.",
  NOT_CANCELLABLE: "That booking can't be cancelled.",
  NOT_FOUND: "Not found.",
};

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const actor = await getSession();
  if (!actor) redirect("/login");

  if (actor.role !== "MEMBER") {
    return (
      <AppShell actor={actor}><h1 className="text-2xl font-bold">Bookings are available to members only.</h1></AppShell>
    );
  }

  const [bookings, classes, { error }] = await Promise.all([listMyBookings(actor), listUpcomingClasses(actor), searchParams]);
  const errorCode = typeof error === "string" ? error : undefined;
  const errorMessage = errorCode ? (ERROR_MESSAGES[errorCode] ?? "Something went wrong.") : null;

  return (
    <AppShell actor={actor}>
      <div className="mb-8"><p className="text-sm font-semibold uppercase tracking-widest text-blue-600">Member dashboard</p><h1 className="mt-1 text-3xl font-bold">My bookings</h1><p className="mt-2 text-slate-600">Welcome back, {actor.fullName}.</p></div>
      {errorMessage ? <p role="alert" className="mb-6 rounded-md border border-red-200 bg-red-50 p-4 text-red-800">{errorMessage}</p> : null}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold">Your schedule</h2>
        {bookings.length === 0 ? <p className="mt-3 text-slate-600">You have no bookings yet. Choose a class below to get started.</p> : (
        <ul className="mt-4 divide-y divide-slate-100">
          {bookings.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div><p className="font-semibold">{b.classTitle}</p><p className="text-sm text-slate-600">{b.classStartsAt.toLocaleString()} · <span className="font-medium">{b.status}</span></p></div>
              {b.status === "BOOKED" ? (
                <form action={cancelBookingFormAction}>
                  <input type="hidden" name="bookingId" value={b.id} />
                  <button className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50" type="submit">Cancel</button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}</section>
      <section className="mt-8"><h2 className="text-xl font-semibold">Upcoming classes</h2>
      {classes.length === 0 ? <p className="mt-3 text-slate-600">No upcoming classes are scheduled.</p> : (
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {classes.map((c) => (
            <li key={c.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-semibold">{c.title}</h3><p className="mt-1 text-sm text-slate-600">{c.startsAt.toLocaleString()} – {c.endsAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p><p className="mt-1 text-sm text-slate-600">Capacity {c.capacity}</p>
              <form action={bookClassFormAction}>
                <input type="hidden" name="classId" value={c.id} />
                <button className="mt-4 rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700" type="submit">Book class</button>
              </form>
            </li>
          ))}
        </ul>
      )}</section>
    </AppShell>
  );
}
