import "server-only";
import { and, desc, eq, gt, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { bookings } from "@/db/schema/bookings";
import { gymClasses } from "@/db/schema/gym-classes";
import { memberships } from "@/db/schema/memberships";
import { users } from "@/db/schema/users";
import type { Actor } from "@/lib/auth/session";
import { ConflictError, ForbiddenError, NotFoundError, PG_UNIQUE_VIOLATION, pgErrorCode } from "@/lib/errors";
import { bookClassSchema, bookingIdSchema, classIdSchema, parseInput } from "@/lib/validation/schemas";
import { assertRole } from "./authz";

const bookingView = {
  id: bookings.id,
  status: bookings.status,
  createdAt: bookings.createdAt,
  classId: gymClasses.id,
  classTitle: gymClasses.title,
  classStartsAt: gymClasses.startsAt,
  classEndsAt: gymClasses.endsAt,
};
export type BookingView = {
  id: string;
  status: "BOOKED" | "CANCELLED" | "ATTENDED";
  createdAt: Date;
  classId: string;
  classTitle: string;
  classStartsAt: Date;
  classEndsAt: Date;
};

/** MEMBER only: the actor's own bookings. */
export async function listMyBookings(actor: Actor): Promise<BookingView[]> {
  assertRole(actor, "MEMBER");
  return db
    .select(bookingView)
    .from(bookings)
    .innerJoin(gymClasses, eq(gymClasses.id, bookings.classId))
    .where(eq(bookings.memberId, actor.id))
    .orderBy(desc(bookings.createdAt));
}

/**
 * MEMBER books a class for themselves. The class row is locked (SELECT ... FOR UPDATE) so concurrent
 * bookings for the last seat are serialised; the partial unique index is the final double-booking guard.
 */
export async function bookClass(actor: Actor, input: unknown): Promise<{ id: string; classId: string }> {
  assertRole(actor, "MEMBER");
  const { classId } = parseInput(bookClassSchema, input);

  try {
    return await db.transaction(async (tx) => {
      const [gymClass] = await tx
        .select({ id: gymClasses.id, startsAt: gymClasses.startsAt, capacity: gymClasses.capacity })
        .from(gymClasses)
        .where(eq(gymClasses.id, classId))
        .for("update");
      if (!gymClass) throw new NotFoundError();

      const now = new Date();
      if (gymClass.startsAt <= now) throw new ConflictError("CLASS_STARTED", "This class has already started");

      const [membership] = await tx
        .select({ id: memberships.id })
        .from(memberships)
        .where(
          and(
            eq(memberships.memberId, actor.id),
            eq(memberships.status, "ACTIVE"),
            lte(memberships.startsAt, now),
            gt(memberships.endsAt, now),
          ),
        )
        .limit(1);
      if (!membership) throw new ForbiddenError("An active membership is required to book", "MEMBERSHIP_REQUIRED");

      const [existing] = await tx
        .select({ id: bookings.id })
        .from(bookings)
        .where(and(eq(bookings.memberId, actor.id), eq(bookings.classId, classId), eq(bookings.status, "BOOKED")))
        .limit(1);
      if (existing) throw new ConflictError("ALREADY_BOOKED", "You have already booked this class");

      const [{ taken }] = await tx
        .select({ taken: sql<number>`count(*)::int` })
        .from(bookings)
        .where(and(eq(bookings.classId, classId), ne(bookings.status, "CANCELLED")));
      if (taken >= gymClass.capacity) throw new ConflictError("CLASS_FULL", "This class is full");

      const [created] = await tx
        .insert(bookings)
        .values({ memberId: actor.id, classId })
        .returning({ id: bookings.id, classId: bookings.classId });
      return created;
    });
  } catch (error) {
    if (pgErrorCode(error) === PG_UNIQUE_VIOLATION) {
      throw new ConflictError("ALREADY_BOOKED", "You have already booked this class");
    }
    throw error;
  }
}

/** MEMBER cancels own booking; ADMIN may cancel any. Bookings outside the actor's scope are 404. */
export async function cancelBooking(actor: Actor, input: unknown): Promise<{ id: string; status: "CANCELLED" }> {
  assertRole(actor, "MEMBER", "ADMIN");
  const { bookingId } = parseInput(bookingIdSchema, input);

  const scope =
    actor.role === "ADMIN"
      ? eq(bookings.id, bookingId) // explicit ADMIN bypass of ownership
      : and(eq(bookings.id, bookingId), eq(bookings.memberId, actor.id));

  const [booking] = await db
    .select({ id: bookings.id, status: bookings.status, startsAt: gymClasses.startsAt })
    .from(bookings)
    .innerJoin(gymClasses, eq(gymClasses.id, bookings.classId))
    .where(scope)
    .limit(1);
  if (!booking) throw new NotFoundError();
  if (booking.status !== "BOOKED") throw new ConflictError("NOT_CANCELLABLE", "Only active bookings can be cancelled");
  if (booking.startsAt <= new Date()) throw new ConflictError("CLASS_STARTED", "This class has already started");

  const [updated] = await db
    .update(bookings)
    .set({ status: "CANCELLED" })
    .where(and(eq(bookings.id, booking.id), eq(bookings.status, "BOOKED")))
    .returning({ id: bookings.id });
  if (!updated) throw new ConflictError("NOT_CANCELLABLE", "Only active bookings can be cancelled");
  return { id: updated.id, status: "CANCELLED" };
}

export type RosterEntry = { bookingId: string; status: "BOOKED" | "CANCELLED" | "ATTENDED"; memberId: string; memberName: string };

/** TRAINER sees rosters of their own classes only (others are 404); ADMIN sees any. */
export async function getClassRoster(actor: Actor, input: unknown): Promise<RosterEntry[]> {
  assertRole(actor, "TRAINER", "ADMIN");
  const { classId } = parseInput(classIdSchema, input);

  const classScope =
    actor.role === "ADMIN"
      ? eq(gymClasses.id, classId) // explicit ADMIN bypass
      : and(eq(gymClasses.id, classId), eq(gymClasses.trainerId, actor.id));

  const [gymClass] = await db.select({ id: gymClasses.id }).from(gymClasses).where(classScope).limit(1);
  if (!gymClass) throw new NotFoundError();

  return db
    .select({ bookingId: bookings.id, status: bookings.status, memberId: users.id, memberName: users.fullName })
    .from(bookings)
    .innerJoin(users, eq(users.id, bookings.memberId))
    .where(eq(bookings.classId, gymClass.id))
    .orderBy(users.fullName);
}

/** TRAINER marks attendance on bookings of their own classes; ADMIN on any. */
export async function markAttendance(actor: Actor, input: unknown): Promise<{ id: string; status: "ATTENDED" }> {
  assertRole(actor, "TRAINER", "ADMIN");
  const { bookingId } = parseInput(bookingIdSchema, input);

  const scope =
    actor.role === "ADMIN"
      ? eq(bookings.id, bookingId) // explicit ADMIN bypass
      : and(eq(bookings.id, bookingId), eq(gymClasses.trainerId, actor.id));

  const [booking] = await db
    .select({ id: bookings.id, status: bookings.status })
    .from(bookings)
    .innerJoin(gymClasses, eq(gymClasses.id, bookings.classId))
    .where(scope)
    .limit(1);
  if (!booking) throw new NotFoundError();
  if (booking.status !== "BOOKED") throw new ConflictError("NOT_MARKABLE", "Only active bookings can be marked attended");

  const [updated] = await db
    .update(bookings)
    .set({ status: "ATTENDED" })
    .where(and(eq(bookings.id, booking.id), eq(bookings.status, "BOOKED")))
    .returning({ id: bookings.id });
  if (!updated) throw new ConflictError("NOT_MARKABLE", "Only active bookings can be marked attended");
  return { id: updated.id, status: "ATTENDED" };
}
