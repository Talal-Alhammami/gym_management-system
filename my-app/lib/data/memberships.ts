import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { memberships, type Membership } from "@/db/schema/memberships";
import { users } from "@/db/schema/users";
import type { Actor } from "@/lib/auth/session";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { createMembershipSchema, idSchema, parseInput, updateMembershipSchema } from "@/lib/validation/schemas";
import { z } from "zod";
import { assertRole } from "./authz";

const membershipIdSchema = z.strictObject({ membershipId: idSchema });
const memberIdSchema = z.strictObject({ memberId: idSchema });

/** MEMBER: own memberships only. */
export async function listMyMemberships(actor: Actor): Promise<Membership[]> {
  assertRole(actor, "MEMBER");
  return db.select().from(memberships).where(eq(memberships.memberId, actor.id)).orderBy(desc(memberships.endsAt));
}

export async function adminListMemberships(actor: Actor, input: unknown): Promise<Membership[]> {
  assertRole(actor, "ADMIN");
  const { memberId } = parseInput(memberIdSchema, input);
  return db.select().from(memberships).where(eq(memberships.memberId, memberId)).orderBy(desc(memberships.endsAt));
}

export async function createMembership(actor: Actor, input: unknown): Promise<Membership> {
  assertRole(actor, "ADMIN");
  const data = parseInput(createMembershipSchema, input);
  const [member] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, data.memberId), eq(users.role, "MEMBER")))
    .limit(1);
  if (!member) throw new ValidationError({ memberId: ["Must reference a member"] });

  const [created] = await db
    .insert(memberships)
    .values({ memberId: data.memberId, plan: data.plan, status: data.status, startsAt: data.startsAt, endsAt: data.endsAt })
    .returning();
  return created;
}

export async function updateMembership(actor: Actor, input: unknown): Promise<Membership> {
  assertRole(actor, "ADMIN");
  const { membershipId, plan, status, endsAt } = parseInput(updateMembershipSchema, input);
  const [current] = await db.select().from(memberships).where(eq(memberships.id, membershipId)).limit(1);
  if (!current) throw new NotFoundError();
  if (endsAt && endsAt <= current.startsAt) {
    throw new ConflictError("INVALID_DATES", "endsAt must be after the membership start");
  }
  const [updated] = await db
    .update(memberships)
    .set({ plan, status, endsAt })
    .where(eq(memberships.id, membershipId))
    .returning();
  return updated;
}

export async function deleteMembership(actor: Actor, input: unknown): Promise<{ id: string }> {
  assertRole(actor, "ADMIN");
  const { membershipId } = parseInput(membershipIdSchema, input);
  const [deleted] = await db.delete(memberships).where(eq(memberships.id, membershipId)).returning({ id: memberships.id });
  if (!deleted) throw new NotFoundError();
  return deleted;
}
