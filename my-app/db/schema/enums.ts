import { pgEnum } from "drizzle-orm/pg-core";

// Single source of truth for roles. Import `ROLES` / `Role` from here everywhere.
export const ROLES = ["ADMIN", "TRAINER", "MEMBER"] as const;
export type Role = (typeof ROLES)[number];
export const roleEnum = pgEnum("role", ROLES);

export const MEMBERSHIP_STATUSES = ["ACTIVE", "PAUSED", "EXPIRED", "CANCELLED"] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];
export const membershipStatusEnum = pgEnum("membership_status", MEMBERSHIP_STATUSES);

export const BOOKING_STATUSES = ["BOOKED", "CANCELLED", "ATTENDED"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export const bookingStatusEnum = pgEnum("booking_status", BOOKING_STATUSES);
