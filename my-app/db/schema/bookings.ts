import { sql } from "drizzle-orm";
import { index, pgTable, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { bookingStatusEnum } from "./enums";
import { gymClasses } from "./gym-classes";
import { users } from "./users";

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => gymClasses.id, { onDelete: "cascade" }),
    status: bookingStatusEnum("status").notNull().default("BOOKED"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // "My bookings": WHERE member_id = $1 ORDER BY created_at DESC.
    index("bookings_member_created_at_idx").on(t.memberId, t.createdAt.desc()),
    // Roster + capacity count: WHERE class_id = $1 AND status <> 'CANCELLED'.
    index("bookings_class_status_idx").on(t.classId, t.status),
    // Prevents double-booking; cancelled bookings don't block re-booking.
    uniqueIndex("bookings_member_class_active_uq")
      .on(t.memberId, t.classId)
      .where(sql`status = 'BOOKED'`),
  ],
);

export type Booking = typeof bookings.$inferSelect;
