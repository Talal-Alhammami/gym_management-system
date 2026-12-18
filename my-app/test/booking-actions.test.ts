import { beforeEach, describe, expect, it, vi } from "vitest";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
  requireSession: vi.fn(),
  bookClass: vi.fn(),
  cancelBooking: vi.fn(),
  listMyBookings: vi.fn(),
  listUpcomingClasses: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ requireRole: mocks.requireRole, requireSession: mocks.requireSession }));
vi.mock("@/lib/data/bookings", () => ({
  bookClass: mocks.bookClass,
  cancelBooking: mocks.cancelBooking,
  listMyBookings: mocks.listMyBookings,
}));
vi.mock("@/lib/data/classes", () => ({ listUpcomingClasses: mocks.listUpcomingClasses }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

import { bookClassAction, cancelBookingAction } from "@/app/bookings/actions";

const member = { id: "2b788b12-c423-4e31-bd68-402d4c4638a2", role: "MEMBER" as const, email: "member@gym.local", fullName: "Member" };
const classId = "9f92aa5e-bec8-49b3-91b5-584ec717587a";
const bookingId = "a0f4e3ec-f134-4a63-a5e6-901a80d86c54";

describe("booking server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireRole.mockResolvedValue(member);
  });

  it("books a class for the authenticated member", async () => {
    mocks.bookClass.mockResolvedValue({ id: bookingId, classId });

    await expect(bookClassAction({ classId })).resolves.toEqual({ ok: true, data: { id: bookingId, classId } });
    expect(mocks.requireRole).toHaveBeenCalledWith("MEMBER");
    expect(mocks.bookClass).toHaveBeenCalledWith(member, { classId });
  });

  it("returns invalid input errors from the booking boundary", async () => {
    mocks.bookClass.mockRejectedValue(new ValidationError({ classId: ["Invalid UUID"] }));

    await expect(bookClassAction({ classId: "bad" })).resolves.toMatchObject({ ok: false, status: 400, code: "INVALID_INPUT" });
  });

  it("rejects a caller without the member role before accessing booking data", async () => {
    mocks.requireRole.mockRejectedValue(new ForbiddenError());

    await expect(bookClassAction({ classId })).resolves.toMatchObject({ ok: false, status: 403, code: "FORBIDDEN" });
    expect(mocks.bookClass).not.toHaveBeenCalled();
  });

  it("does not reveal another member's booking when cancellation is out of scope", async () => {
    mocks.cancelBooking.mockRejectedValue(new NotFoundError());

    await expect(cancelBookingAction({ bookingId })).resolves.toMatchObject({ ok: false, status: 404, code: "NOT_FOUND" });
    expect(mocks.cancelBooking).toHaveBeenCalledWith(member, { bookingId });
  });
});
