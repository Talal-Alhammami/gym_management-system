import "server-only";
import type { Redis } from "ioredis";
import { env } from "@/lib/env";

const globalForRedis = globalThis as unknown as { __gymRedis?: Promise<Redis> };

async function createClient(): Promise<Redis> {
  if (env.REDIS_URL) {
    const { Redis: RedisClient } = await import("ioredis");
    return new RedisClient(env.REDIS_URL, { maxRetriesPerRequest: 3 });
  }
  if (env.NODE_ENV === "production") {
    throw new Error("REDIS_URL is required in production; refusing to use the in-memory mock");
  }
  const { default: RedisMock } = await import("ioredis-mock");
  return new RedisMock();
}

/** Single Redis entry point for the app. Never import `ioredis` directly elsewhere. */
export function getRedis(): Promise<Redis> {
  globalForRedis.__gymRedis ??= createClient();
  return globalForRedis.__gymRedis;
}
