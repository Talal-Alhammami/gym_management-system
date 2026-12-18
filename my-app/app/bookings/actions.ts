"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { runAction } from "@/lib/action-result";
import { requireRole, requireSession } from "@/lib/auth/session";
import { bookClass, cancelBooking, listMyBookings } from "@/lib/data/bookings";
import { listUpcomingClasses } from "@/lib/data/classes";

export async function listMyBookingsAction() {
  return runAction(async () => listMyBookings(await requireRole("MEMBER")));
}

export async function listUpcomingClassesAction() {
  return runAction(async () => listUpcomingClasses(await requireSession()));
}

export async function bookClassAction(input: unknown) {
  return runAction(async () => bookClass(await requireRole("MEMBER"), input));
}

export async function cancelBookingAction(input: unknown) {
  return runAction(async () => cancelBooking(await requireRole("MEMBER", "ADMIN"), input));
}

export async function bookClassFormAction(formData: FormData): Promise<void> {
  const result = await bookClassAction({ classId: formData.get("classId") });
  revalidatePath("/bookings");
  redirect(result.ok ? "/bookings" : `/bookings?error=${encodeURIComponent(result.code)}`);
}

export async function cancelBookingFormAction(formData: FormData): Promise<void> {
  const result = await cancelBookingAction({ bookingId: formData.get("bookingId") });
  revalidatePath("/bookings");
  redirect(result.ok ? "/bookings" : `/bookings?error=${encodeURIComponent(result.code)}`);
}
