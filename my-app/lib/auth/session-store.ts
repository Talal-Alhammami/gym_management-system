import "server-only";
import { z } from "zod";
import { ROLES, type Role } from "@/db/schema/enums";
import { env } from "@/lib/env";
import { getRedis } from "@/lib/redis";
import { generateSessionToken, isWellFormedToken, sessionKey } from "./tokens";

const sessionRecordSchema = z.object({
  userId: z.uuid(),
  role: z.enum(ROLES),
  createdAt: z.string(),
});
export type SessionRecord = z.infer<typeof sessionRecordSchema>;

export async function createSessionRecord(userId: string, role: Role): Promise<{ token: string; ttlSeconds: number }> {
  const redis = await getRedis();
  const token = generateSessionToken();
  const record: SessionRecord = { userId, role, createdAt: new Date().toISOString() };
  await redis.set(sessionKey(token), JSON.stringify(record), "EX", env.SESSION_TTL_SECONDS);
  return { token, ttlSeconds: env.SESSION_TTL_SECONDS };
}

export async function readSessionRecord(token: string): Promise<SessionRecord | null> {
  if (!isWellFormedToken(token)) return null;
  const redis = await getRedis();
  const raw = await redis.get(sessionKey(token));
  if (!raw) return null;
  try {
    const parsed = sessionRecordSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function deleteSessionRecord(token: string): Promise<void> {
  if (!isWellFormedToken(token)) return;
  const redis = await getRedis();
  await redis.del(sessionKey(token));
}
