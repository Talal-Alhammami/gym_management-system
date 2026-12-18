import "server-only";
import { AppError, type FieldErrors } from "@/lib/errors";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; code: string; error: string; fieldErrors?: FieldErrors };

export function toErrorResult(error: unknown): Extract<ActionResult<never>, { ok: false }> {
  if (error instanceof AppError) {
    return { ok: false, status: error.status, code: error.code, error: error.message, fieldErrors: error.fieldErrors };
  }
  // Unexpected: log the error type only (no payloads, tokens or PII) and return a generic message.
  console.error("Unexpected server error:", error instanceof Error ? error.name : typeof error);
  return { ok: false, status: 500, code: "INTERNAL", error: "Something went wrong" };
}

/** Runs a Server Action body and converts thrown errors into a serialisable result. */
export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    return toErrorResult(error);
  }
}
