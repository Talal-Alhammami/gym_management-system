import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "./users";

export const gymClasses = pgTable(
  "gym_classes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    trainerId: uuid("trainer_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 120 }).notNull(),
    description: text("description"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    capacity: integer("capacity").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Class schedule: WHERE starts_at >= now() ORDER BY starts_at.
    index("gym_classes_starts_at_idx").on(t.startsAt),
    // Trainer's own classes: WHERE trainer_id = $1 ORDER BY starts_at.
    index("gym_classes_trainer_starts_at_idx").on(t.trainerId, t.startsAt),
    check("gym_classes_capacity_positive_chk", sql`${t.capacity} > 0`),
    check("gym_classes_ends_after_starts_chk", sql`${t.endsAt} > ${t.startsAt}`),
  ],
);

export type GymClass = typeof gymClasses.$inferSelect;
