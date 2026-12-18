import "server-only";
import { hash, verify } from "@node-rs/argon2";

/** Argon2id is the library default (asserted in tests via the `$argon2id$` prefix). */
export function hashPassword(plain: string): Promise<string> {
  return hash(plain);
}

export async function verifyPassword(passwordHash: string, plain: string): Promise<boolean> {
  try {
    return await verify(passwordHash, plain);
  } catch {
    return false;
  }
}

let dummyHash: Promise<string> | undefined;

/** Burns comparable time when the user doesn't exist, so login timing doesn't reveal valid emails. */
export async function verifyAgainstDummy(plain: string): Promise<false> {
  dummyHash ??= hashPassword("dummy-password-for-timing-equalisation");
  await verifyPassword(await dummyHash, plain);
  return false;
}
