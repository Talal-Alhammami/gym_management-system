import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { listMyBookings } from "@/lib/data/bookings";
import { listUpcomingClasses } from "@/lib/data/classes";
import { logoutFormAction } from "../login/actions";
import { bookClassFormAction, cancelBookingFormAction } from "./actions";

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

  const logout = (
    <form action={logoutFormAction}>
      <button type="submit">Sign out</button>
    </form>
  );

  if (actor.role !== "MEMBER") {
    return (
      <main>
        <h1>My bookings</h1>
        <p>Bookings are available to members only.</p>
        {logout}
      </main>
    );
  }

  const [bookings, classes, { error }] = await Promise.all([listMyBookings(actor), listUpcomingClasses(actor), searchParams]);
  const errorCode = typeof error === "string" ? error : undefined;
  const errorMessage = errorCode ? (ERROR_MESSAGES[errorCode] ?? "Something went wrong.") : null;

  return (
    <main>
      <h1>My bookings</h1>
      <p>Signed in as {actor.fullName}</p>
      {logout}
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}

      {bookings.length === 0 ? (
        <p>You have no bookings yet.</p>
      ) : (
        <ul>
          {bookings.map((b) => (
            <li key={b.id}>
              {b.classTitle} — {b.classStartsAt.toLocaleString()} — {b.status}
              {b.status === "BOOKED" ? (
                <form action={cancelBookingFormAction}>
                  <input type="hidden" name="bookingId" value={b.id} />
                  <button type="submit">Cancel</button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <h2>Upcoming classes</h2>
      {classes.length === 0 ? (
        <p>No upcoming classes.</p>
      ) : (
        <ul>
          {classes.map((c) => (
            <li key={c.id}>
              {c.title} — {c.startsAt.toLocaleString()} (capacity {c.capacity})
              <form action={bookClassFormAction}>
                <input type="hidden" name="classId" value={c.id} />
                <button type="submit">Book</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
