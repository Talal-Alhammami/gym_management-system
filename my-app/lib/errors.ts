export type FieldErrors = Record<string, string[]>;

/** Base class for expected, client-safe errors. `message` must never contain secrets or PII. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fieldErrors?: FieldErrors,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(fieldErrors: FieldErrors, message = "Invalid input") {
    super(400, "INVALID_INPUT", message, fieldErrors);
  }
}

export class UnauthenticatedError extends AppError {
  constructor() {
    super(401, "UNAUTHENTICATED", "Authentication required");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You are not allowed to perform this action", code = "FORBIDDEN") {
    super(403, code, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Not found") {
    super(404, "NOT_FOUND", message);
  }
}

export class ConflictError extends AppError {
  constructor(code: string, message: string) {
    super(409, code, message);
  }
}

export class RateLimitError extends AppError {
  constructor(readonly retryAfterSeconds: number) {
    super(429, "RATE_LIMITED", "Too many attempts. Try again later.");
  }
}

/** Postgres SQLSTATE of an error, unwrapping drizzle's query error wrapper. */
export function pgErrorCode(error: unknown): string | undefined {
  let current: unknown = error;
  for (let depth = 0; depth < 3 && current && typeof current === "object"; depth++) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)) return code;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}

export const PG_UNIQUE_VIOLATION = "23505";
export const PG_FOREIGN_KEY_VIOLATION = "23503";
