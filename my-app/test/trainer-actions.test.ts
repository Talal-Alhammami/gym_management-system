import { beforeEach, describe, expect, it, vi } from "vitest";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({ requireRole: vi.fn(), markAttendance: vi.fn(), getClassRoster: vi.fn(), listTeachingClasses: vi.fn() }));

vi.mock("@/lib/auth/session", () => ({ requireRole: mocks.requireRole }));
vi.mock("@/lib/data/bookings", () => ({ markAttendance: mocks.markAttendance, getClassRoster: mocks.getClassRoster }));
vi.mock("@/lib/data/classes", () => ({ listTeachingClasses: mocks.listTeachingClasses }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

import { markAttendanceAction } from "@/app/trainer/actions";

const trainer = { id: "4be7e12e-8b10-4f20-a2cf-fc91b4ca0002", role: "TRAINER" as const, email: "trainer@gym.local", fullName: "Trainer" };
const bookingId = "a0f4e3ec-f134-4a63-a5e6-901a80d86c54";

describe("trainer server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireRole.mockResolvedValue(trainer);
  });

  it("marks attendance for a booking in the trainer's assigned class", async () => {
    mocks.markAttendance.mockResolvedValue({ id: bookingId, status: "ATTENDED" });

    await expect(markAttendanceAction({ bookingId })).resolves.toEqual({ ok: true, data: { id: bookingId, status: "ATTENDED" } });
    expect(mocks.requireRole).toHaveBeenCalledWith("TRAINER", "ADMIN");
    expect(mocks.markAttendance).toHaveBeenCalledWith(trainer, { bookingId });
  });

  it("returns invalid attendance input", async () => {
    mocks.markAttendance.mockRejectedValue(new ValidationError({ bookingId: ["Invalid UUID"] }));

    await expect(markAttendanceAction({ bookingId: "bad" })).resolves.toMatchObject({ ok: false, status: 400, code: "INVALID_INPUT" });
  });

  it("rejects members before querying trainer data", async () => {
    mocks.requireRole.mockRejectedValue(new ForbiddenError());

    await expect(markAttendanceAction({ bookingId })).resolves.toMatchObject({ ok: false, status: 403, code: "FORBIDDEN" });
    expect(mocks.markAttendance).not.toHaveBeenCalled();
  });

  it("returns not found when a booking belongs to another trainer's class", async () => {
    mocks.markAttendance.mockRejectedValue(new NotFoundError());

    await expect(markAttendanceAction({ bookingId })).resolves.toMatchObject({ ok: false, status: 404, code: "NOT_FOUND" });
  });
});
