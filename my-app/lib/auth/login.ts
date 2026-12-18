import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema/users";
import { AppError, RateLimitError } from "@/lib/errors";
import { loginSchema, parseInput } from "@/lib/validation/schemas";
import { verifyAgainstDummy, verifyPassword } from "./password";
import { LOGIN_LIMIT, LOGIN_WINDOW_SECONDS, hitRateLimit, loginRateLimitKey, resetRateLimit } from "./rate-limit";
import { type Actor, endSession, getClientIp, startSession } from "./session";

class InvalidCredentialsError extends AppError {
  constructor() {
    // Same message for unknown email, wrong password and inactive account.
    super(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
}

export async function login(input: unknown): Promise<Actor> {
  const { email, password } = parseInput(loginSchema, input);
  const ip = await getClientIp();

  const key = loginRateLimitKey(ip, email);
  const limit = await hitRateLimit(key, LOGIN_LIMIT, LOGIN_WINDOW_SECONDS);
  if (!limit.allowed) throw new RateLimitError(limit.retryAfterSeconds);

  const [user] = await db
    .select({
      id: users.id,
      role: users.role,
      email: users.email,
      fullName: users.fullName,
      isActive: users.isActive,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(sql`lower(${users.email})`, email))
    .limit(1);

  const valid = user ? await verifyPassword(user.passwordHash, password) : await verifyAgainstDummy(password);
  if (!user || !valid || !user.isActive) throw new InvalidCredentialsError();

  await resetRateLimit(key);
  await startSession(user.id, user.role);
  return { id: user.id, role: user.role, email: user.email, fullName: user.fullName };
}

export async function logout(): Promise<void> {
  await endSession();
}
