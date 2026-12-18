import { beforeEach, describe, expect, it, vi } from "vitest";
import { ForbiddenError, ValidationError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(), adminCreateUser: vi.fn(), adminDeleteUser: vi.fn(), adminListUsers: vi.fn(), adminUpdateUser: vi.fn(),
  adminListMemberships: vi.fn(), createMembership: vi.fn(), deleteMembership: vi.fn(), updateMembership: vi.fn(),
  createClass: vi.fn(), deleteClass: vi.fn(), updateClass: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ requireRole: mocks.requireRole }));
vi.mock("@/lib/data/users", () => ({ adminCreateUser: mocks.adminCreateUser, adminDeleteUser: mocks.adminDeleteUser, adminListUsers: mocks.adminListUsers, adminUpdateUser: mocks.adminUpdateUser }));
vi.mock("@/lib/data/memberships", () => ({ adminListMemberships: mocks.adminListMemberships, createMembership: mocks.createMembership, deleteMembership: mocks.deleteMembership, updateMembership: mocks.updateMembership }));
vi.mock("@/lib/data/classes", () => ({ createClass: mocks.createClass, deleteClass: mocks.deleteClass, updateClass: mocks.updateClass }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

import { adminCreateUserAction } from "@/app/admin/actions";

const admin = { id: "6cc66ac8-0eb7-4a0f-b4f3-a953a357c2f0", role: "ADMIN" as const, email: "admin@gym.local", fullName: "Admin" };
const userId = "a0f4e3ec-f134-4a63-a5e6-901a80d86c54";

describe("administrator server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireRole.mockResolvedValue(admin);
  });

  it("creates a user as the authenticated administrator", async () => {
    const input = { email: "new@gym.local", fullName: "New User", password: "secure-password", role: "MEMBER" };
    const created = { id: userId, email: input.email, fullName: input.fullName, role: "MEMBER", isActive: true, createdAt: new Date() };
    mocks.adminCreateUser.mockResolvedValue(created);

    await expect(adminCreateUserAction(input)).resolves.toEqual({ ok: true, data: created });
    expect(mocks.requireRole).toHaveBeenCalledWith("ADMIN");
    expect(mocks.adminCreateUser).toHaveBeenCalledWith(admin, input);
  });

  it("returns validation errors for an invalid user payload", async () => {
    mocks.adminCreateUser.mockRejectedValue(new ValidationError({ email: ["Invalid email"] }));

    await expect(adminCreateUserAction({ email: "bad" })).resolves.toMatchObject({ ok: false, status: 400, code: "INVALID_INPUT" });
  });

  it("rejects non-administrators before invoking user management", async () => {
    mocks.requireRole.mockRejectedValue(new ForbiddenError());

    await expect(adminCreateUserAction({})).resolves.toMatchObject({ ok: false, status: 403, code: "FORBIDDEN" });
    expect(mocks.adminCreateUser).not.toHaveBeenCalled();
  });
});
