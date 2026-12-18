"use server";

import { runAction } from "@/lib/action-result";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import { getClassRoster, markAttendance } from "@/lib/data/bookings";
import { listTeachingClasses } from "@/lib/data/classes";

export async function listTeachingClassesAction() {
  return runAction(async () => listTeachingClasses(await requireRole("TRAINER", "ADMIN")));
}

export async function getClassRosterAction(input: unknown) {
  return runAction(async () => getClassRoster(await requireRole("TRAINER", "ADMIN"), input));
}

export async function markAttendanceAction(input: unknown) {
  return runAction(async () => markAttendance(await requireRole("TRAINER", "ADMIN"), input));
}

export async function markAttendanceFormAction(formData: FormData): Promise<void> {
  const classId = String(formData.get("classId") ?? "");
  const result = await markAttendanceAction({ bookingId: formData.get("bookingId") });
  revalidatePath("/trainer");
  redirect(result.ok ? `/trainer?classId=${encodeURIComponent(classId)}&updated=1` : `/trainer?classId=${encodeURIComponent(classId)}&error=${encodeURIComponent(result.code)}`);
}
