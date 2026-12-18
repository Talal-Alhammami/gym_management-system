import "server-only";
import type { Role } from "@/db/schema/enums";
import type { Actor } from "@/lib/auth/session";
import { ForbiddenError } from "@/lib/errors";

/** Role gate for data-access functions. Deny by default: only listed roles pass (403 otherwise). */
export function assertRole(actor: Actor, ...allowed: Role[]): void {
  if (!allowed.includes(actor.role)) throw new ForbiddenError();
}
