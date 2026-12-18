import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema/users";
import { hashPassword } from "@/lib/auth/password";
import type { Actor } from "@/lib/auth/session";
import {
  ConflictError,
  NotFoundError,
  PG_FOREIGN_KEY_VIOLATION,
  PG_UNIQUE_VIOLATION,
  pgErrorCode,
} from "@/lib/errors";
import {
  adminCreateUserSchema,
  adminUpdateUserSchema,
  idSchema,
  parseInput,
  updateProfileSchema,
} from "@/lib/validation/schemas";
import { z } from "zod";
import { assertRole } from "./authz";

// Never select password_hash into anything that leaves the data layer.
const publicUserColumns = {
  id: users.id,
  email: users.email,
  fullName: users.fullName,
  role: users.role,
  isActive: users.isActive,
  createdAt: users.createdAt,
};
export type PublicUser = { id: string; email: string; fullName: string; role: "ADMIN" | "TRAINER" | "MEMBER"; isActive: boolean; createdAt: Date };

const userIdSchema = z.strictObject({ userId: idSchema });

export async function getMyProfile(actor: Actor): Promise<PublicUser> {
  assertRole(actor, "ADMIN", "TRAINER", "MEMBER");
  const [me] = await db.select(publicUserColumns).from(users).where(eq(users.id, actor.id)).limit(1);
  if (!me) throw new NotFoundError();
  return me;
}

/** Any role may edit their own display name. Role/email/is_active are not accepted (strict schema). */
export async function updateMyProfile(actor: Actor, input: unknown): Promise<PublicUser> {
  assertRole(actor, "ADMIN", "TRAINER", "MEMBER");
  const { fullName } = parseInput(updateProfileSchema, input);
  const [updated] = await db.update(users).set({ fullName }).where(eq(users.id, actor.id)).returning(publicUserColumns);
  if (!updated) throw new NotFoundError();
  return updated;
}

export async function adminListUsers(actor: Actor): Promise<PublicUser[]> {
  assertRole(actor, "ADMIN");
  return db.select(publicUserColumns).from(users).orderBy(asc(users.email));
}

export async function adminCreateUser(actor: Actor, input: unknown): Promise<PublicUser> {
  assertRole(actor, "ADMIN");
  const data = parseInput(adminCreateUserSchema, input);
  try {
    const [created] = await db
      .insert(users)
      .values({ email: data.email, fullName: data.fullName, role: data.role, passwordHash: await hashPassword(data.password) })
      .returning(publicUserColumns);
    return created;
  } catch (error) {
    if (pgErrorCode(error) === PG_UNIQUE_VIOLATION) throw new ConflictError("EMAIL_TAKEN", "Email is already registered");
    throw error;
  }
}

export async function adminUpdateUser(actor: Actor, input: unknown): Promise<PublicUser> {
  assertRole(actor, "ADMIN");
  const { userId, fullName, role, isActive } = parseInput(adminUpdateUserSchema, input);
  if (userId === actor.id && ((role && role !== "ADMIN") || isActive === false)) {
    throw new ConflictError("SELF_LOCKOUT", "Admins cannot demote or deactivate themselves");
  }
  const [updated] = await db
    .update(users)
    .set({ fullName, role, isActive })
    .where(eq(users.id, userId))
    .returning(publicUserColumns);
  if (!updated) throw new NotFoundError();
  return updated;
}

export async function adminDeleteUser(actor: Actor, input: unknown): Promise<{ id: string }> {
  assertRole(actor, "ADMIN");
  const { userId } = parseInput(userIdSchema, input);
  if (userId === actor.id) throw new ConflictError("SELF_LOCKOUT", "Admins cannot delete themselves");
  try {
    const [deleted] = await db.delete(users).where(eq(users.id, userId)).returning({ id: users.id });
    if (!deleted) throw new NotFoundError();
    return deleted;
  } catch (error) {
    if (pgErrorCode(error) === PG_FOREIGN_KEY_VIOLATION) {
      throw new ConflictError("USER_IN_USE", "Reassign or delete this trainer's classes first");
    }
    throw error;
  }
}
