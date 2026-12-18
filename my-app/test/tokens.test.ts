import { describe, expect, it } from "vitest";
import { generateSessionToken, hashSessionToken, isWellFormedToken, sessionKey } from "@/lib/auth/tokens";

describe("session tokens", () => {
  it("generates a well-formed, opaque session token", () => {
    const token = generateSessionToken();
    expect(token).toHaveLength(43);
    expect(isWellFormedToken(token)).toBe(true);
  });

  it("rejects malformed tokens", () => {
    expect(isWellFormedToken("")).toBe(false);
    expect(isWellFormedToken("not a session token")).toBe(false);
    expect(isWellFormedToken("a".repeat(42))).toBe(false);
  });

  it("uses a deterministic hash-only Redis key", () => {
    const token = "A".repeat(43);
    const hash = hashSessionToken(token);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(sessionKey(token)).toBe(`sess:${hash}`);
    expect(sessionKey(token)).not.toContain(token);
  });
});
