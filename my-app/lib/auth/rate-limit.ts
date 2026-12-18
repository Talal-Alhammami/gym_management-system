import "server-only";
import { createHash } from "node:crypto";
import { getRedis } from "@/lib/redis";

export type RateLimitResult = { allowed: boolean; count: number; retryAfterSeconds: number };

/** Fixed-window counter using only INCR + EXPIRE/TTL (supported by Redis and ioredis-mock). */
export async function hitRateLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  const redis = await getRedis();
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, windowSeconds);
  let ttl = await redis.ttl(key);
  if (ttl < 0) {
    // Self-heal a key that lost its TTL (e.g. crash between INCR and EXPIRE).
    await redis.expire(key, windowSeconds);
    ttl = windowSeconds;
  }
  return { allowed: count <= limit, count, retryAfterSeconds: ttl };
}

export async function resetRateLimit(key: string): Promise<void> {
  const redis = await getRedis();
  await redis.del(key);
}

export const LOGIN_LIMIT = 5;
export const LOGIN_WINDOW_SECONDS = 15 * 60;

/** Hashed so raw emails/IPs never appear in Redis keys. */
export function loginRateLimitKey(ip: string, email: string): string {
  const digest = createHash("sha256").update(`${ip}|${email.toLowerCase()}`).digest("hex");
  return `rl:login:${digest}`;
}
