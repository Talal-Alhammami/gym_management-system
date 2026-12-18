import "server-only";
import { toErrorResult } from "@/lib/action-result";
import { ForbiddenError, RateLimitError, ValidationError } from "@/lib/errors";

export function errorResponse(error: unknown): Response {
  const result = toErrorResult(error);
  const headers = new Headers();
  if (error instanceof RateLimitError) headers.set("Retry-After", String(error.retryAfterSeconds));
  return Response.json(
    { error: result.error, code: result.code, fieldErrors: result.fieldErrors },
    { status: result.status, headers },
  );
}

/** Parses a JSON request body; malformed JSON becomes a 400 instead of a 500. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidationError({ body: ["Body must be valid JSON"] });
  }
}

/**
 * CSRF defence for cookie-authenticated Route Handlers (Server Actions already check Origin).
 * Browsers always send Origin on cross-origin POSTs; if present it must match the Host.
 */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ForbiddenError("Cross-origin request blocked", "CSRF");
  }
  if (!host || originHost !== host) throw new ForbiddenError("Cross-origin request blocked", "CSRF");
}
