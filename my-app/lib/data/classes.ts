import "server-only";
import { and, asc, eq, gte } from "drizzle-orm";
import { db } from "@/db/client";
import { gymClasses, type GymClass } from "@/db/schema/gym-classes";
import { users } from "@/db/schema/users";
import type { Actor } from "@/lib/auth/session";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { classIdSchema, createClassSchema, parseInput, updateClassSchema } from "@/lib/validation/schemas";
import { assertRole } from "./authz";

const classColumns = {
  id: gymClasses.id,
  title: gymClasses.title,
  description: gymClasses.description,
  startsAt: gymClasses.startsAt,
  endsAt: gymClasses.endsAt,
  capacity: gymClasses.capacity,
  trainerId: gymClasses.trainerId,
};
export type ClassView = Omit<GymClass, "createdAt">;

/** Public schedule for any authenticated user (no roster data). */
export async function listUpcomingClasses(actor: Actor): Promise<ClassView[]> {
  assertRole(actor, "ADMIN", "TRAINER", "MEMBER");
  return db.select(classColumns).from(gymClasses).where(gte(gymClasses.startsAt, new Date())).orderBy(asc(gymClasses.startsAt));
}

/** TRAINER: own classes only. ADMIN: all classes. */
export async function listTeachingClasses(actor: Actor): Promise<ClassView[]> {
  assertRole(actor, "TRAINER", "ADMIN");
  const query = db.select(classColumns).from(gymClasses);
  const scoped = actor.role === "ADMIN" ? query : query.where(eq(gymClasses.trainerId, actor.id));
  return scoped.orderBy(asc(gymClasses.startsAt));
}

async function assertActiveTrainer(trainerId: string): Promise<void> {
  const [trainer] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, trainerId), eq(users.role, "TRAINER"), eq(users.isActive, true)))
    .limit(1);
  if (!trainer) throw new ValidationError({ trainerId: ["Must reference an active trainer"] });
}

export async function createClass(actor: Actor, input: unknown): Promise<ClassView> {
  assertRole(actor, "ADMIN");
  const data = parseInput(createClassSchema, input);
  await assertActiveTrainer(data.trainerId);
  const [created] = await db
    .insert(gymClasses)
    .values({
      trainerId: data.trainerId,
      title: data.title,
      description: data.description ?? null,
      startsAt: data.startsAt,
      endsAt: data.endsAt,
      capacity: data.capacity,
    })
    .returning(classColumns);
  return created;
}

export async function updateClass(actor: Actor, input: unknown): Promise<ClassView> {
  assertRole(actor, "ADMIN");
  const { classId, title, description, capacity } = parseInput(updateClassSchema, input);
  const [updated] = await db
    .update(gymClasses)
    .set({ title, description, capacity })
    .where(eq(gymClasses.id, classId))
    .returning(classColumns);
  if (!updated) throw new NotFoundError();
  return updated;
}

export async function deleteClass(actor: Actor, input: unknown): Promise<{ id: string }> {
  assertRole(actor, "ADMIN");
  const { classId } = parseInput(classIdSchema, input);
  const [deleted] = await db.delete(gymClasses).where(eq(gymClasses.id, classId)).returning({ id: gymClasses.id });
  if (!deleted) throw new NotFoundError();
  return deleted;
}
