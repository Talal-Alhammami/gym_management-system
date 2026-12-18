import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { loginSchema, parseInput, updateMembershipSchema } from "@/lib/validation/schemas";

describe("input validation", () => {
  it("normalizes a valid login email", () => {
    expect(parseInput(loginSchema, { email: "  MEMBER@GYM.LOCAL ", password: "password" })).toEqual({
      email: "member@gym.local",
      password: "password",
    });
  });

  it("rejects unexpected fields", () => {
    expect(() => parseInput(loginSchema, { email: "member@gym.local", password: "password", role: "ADMIN" })).toThrow(ValidationError);
  });

  it("reports validation errors by field", () => {
    try {
      parseInput(loginSchema, { email: "not-an-email", password: "" });
      throw new Error("Expected parseInput to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).fieldErrors).toMatchObject({ email: expect.any(Array), password: expect.any(Array) });
    }
  });

  it("requires a membership update to include a change", () => {
    expect(() => parseInput(updateMembershipSchema, { membershipId: "5f7c3cb7-f9ba-4735-8612-9ec724a74c11" })).toThrow(ValidationError);
  });
});
