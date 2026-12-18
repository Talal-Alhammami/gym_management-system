import { sql } from "drizzle-orm";
import { check, index, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { membershipStatusEnum } from "./enums";
import { users } from "./users";

export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    plan: varchar("plan", { length: 64 }).notNull(),
    status: membershipStatusEnum("status").notNull().default("ACTIVE"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Booking eligibility: WHERE member_id = $1 AND status = 'ACTIVE'.
    index("memberships_member_status_idx").on(t.memberId, t.status),
    // "My memberships" list / latest membership: WHERE member_id = $1 ORDER BY ends_at DESC.
    index("memberships_member_ends_at_idx").on(t.memberId, t.endsAt.desc()),
    check("memberships_ends_after_starts_chk", sql`${t.endsAt} > ${t.startsAt}`),
  ],
);

export type Membership = typeof memberships.$inferSelect;
