import "server-only";
import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { db } from "@/db/client";
import type { Role } from "@/db/schema/enums";
import { users } from "@/db/schema/users";
import { env } from "@/lib/env";
import { ForbiddenError, UnauthenticatedError } from "@/lib/errors";
import { createSessionRecord, deleteSessionRecord, readSessionRecord } from "./session-store";

export const SESSION_COOKIE = "gym_session";

/** The authenticated user, always re-loaded from the DB so role/is_active are current. */
export type Actor = { id: string; role: Role; email: string; fullName: string };

export function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function getSession(): Promise<Actor | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const record = await readSessionRecord(token);
  if (!record) return null;

  const [user] = await db
    .select({ id: users.id, role: users.role, email: users.email, fullName: users.fullName, isActive: users.isActive })
    .from(users)
    .where(eq(users.id, record.userId))
    .limit(1);

  if (!user || !user.isActive) {
    await deleteSessionRecord(token);
    return null;
  }
  return { id: user.id, role: user.role, email: user.email, fullName: user.fullName };
}

/** 401 when there is no valid session. */
export async function requireSession(): Promise<Actor> {
  const actor = await getSession();
  if (!actor) throw new UnauthenticatedError();
  return actor;
}

/** 401 when unauthenticated, 403 when the role is not in the allow-list. */
export async function requireRole(...allowed: Role[]): Promise<Actor> {
  const actor = await requireSession();
  if (!allowed.includes(actor.role)) throw new ForbiddenError();
  return actor;
}

/** Issues a fresh session cookie; any previous session token from this browser is revoked (rotation). */
export async function startSession(userId: string, role: Role): Promise<void> {
  const store = await cookies();
  const previous = store.get(SESSION_COOKIE)?.value;
  if (previous) await deleteSessionRecord(previous);

  const { token, ttlSeconds } = await createSessionRecord(userId, role);
  store.set(SESSION_COOKIE, token, sessionCookieOptions(ttlSeconds));
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await deleteSessionRecord(token);
  store.set(SESSION_COOKIE, "", sessionCookieOptions(0));
}

/** Best-effort client IP for rate limiting. Trust X-Forwarded-For only behind a trusted proxy. */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip")?.trim() || "unknown";
}
