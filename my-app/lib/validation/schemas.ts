import { z } from "zod";
import { MEMBERSHIP_STATUSES, ROLES } from "@/db/schema/enums";
import { ValidationError } from "@/lib/errors";

/** safeParse wrapper: returns typed data or throws a 400 ValidationError with field messages. */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.length ? issue.path.join(".") : "_";
      (fieldErrors[key] ??= []).push(issue.message);
    }
    throw new ValidationError(fieldErrors);
  }
  return result.data;
}

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const fullName = z.string().trim().min(1).max(120);
const isoDate = z.coerce.date();

export const idSchema = z.uuid();

// Strict objects reject unknown keys, so payload fields like `role` or `memberId` cannot sneak in.
export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1).max(256),
});

export const bookClassSchema = z.strictObject({ classId: idSchema });
export const bookingIdSchema = z.strictObject({ bookingId: idSchema });
export const classIdSchema = z.strictObject({ classId: idSchema });

export const updateProfileSchema = z.strictObject({ fullName });

export const adminCreateUserSchema = z.strictObject({
  email,
  fullName,
  password: z.string().min(12).max(256),
  role: z.enum(ROLES),
});

export const adminUpdateUserSchema = z
  .strictObject({
    userId: idSchema,
    fullName: fullName.optional(),
    role: z.enum(ROLES).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((v) => v.fullName !== undefined || v.role !== undefined || v.isActive !== undefined, {
    message: "Provide at least one field to update",
  });

export const createMembershipSchema = z
  .strictObject({
    memberId: idSchema,
    plan: z.string().trim().min(1).max(64),
    status: z.enum(MEMBERSHIP_STATUSES).default("ACTIVE"),
    startsAt: isoDate,
    endsAt: isoDate,
  })
  .refine((v) => v.endsAt > v.startsAt, { path: ["endsAt"], message: "endsAt must be after startsAt" });

export const updateMembershipSchema = z
  .strictObject({
    membershipId: idSchema,
    plan: z.string().trim().min(1).max(64).optional(),
    status: z.enum(MEMBERSHIP_STATUSES).optional(),
    endsAt: isoDate.optional(),
  })
  .refine((v) => v.plan !== undefined || v.status !== undefined || v.endsAt !== undefined, {
    message: "Provide at least one field to update",
  });

export const createClassSchema = z
  .strictObject({
    trainerId: idSchema,
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(2000).optional(),
    startsAt: isoDate,
    endsAt: isoDate,
    capacity: z.number().int().min(1).max(500),
  })
  .refine((v) => v.endsAt > v.startsAt, { path: ["endsAt"], message: "endsAt must be after startsAt" });

export const updateClassSchema = z
  .strictObject({
    classId: idSchema,
    title: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(2000).optional(),
    capacity: z.number().int().min(1).max(500).optional(),
  })
  .refine((v) => v.title !== undefined || v.description !== undefined || v.capacity !== undefined, {
    message: "Provide at least one field to update",
  });
