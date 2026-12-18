"use server";

import { type ActionResult, runAction } from "@/lib/action-result";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import { createClass, deleteClass, updateClass } from "@/lib/data/classes";
import {
  adminListMemberships,
  createMembership,
  deleteMembership,
  updateMembership,
} from "@/lib/data/memberships";
import { adminCreateUser, adminDeleteUser, adminListUsers, adminUpdateUser } from "@/lib/data/users";

export async function adminListUsersAction() {
  return runAction(async () => adminListUsers(await requireRole("ADMIN")));
}
export async function adminCreateUserAction(input: unknown) {
  return runAction(async () => adminCreateUser(await requireRole("ADMIN"), input));
}
export async function adminUpdateUserAction(input: unknown) {
  return runAction(async () => adminUpdateUser(await requireRole("ADMIN"), input));
}
export async function adminDeleteUserAction(input: unknown) {
  return runAction(async () => adminDeleteUser(await requireRole("ADMIN"), input));
}

export async function adminListMembershipsAction(input: unknown) {
  return runAction(async () => adminListMemberships(await requireRole("ADMIN"), input));
}
export async function createMembershipAction(input: unknown) {
  return runAction(async () => createMembership(await requireRole("ADMIN"), input));
}
export async function updateMembershipAction(input: unknown) {
  return runAction(async () => updateMembership(await requireRole("ADMIN"), input));
}
export async function deleteMembershipAction(input: unknown) {
  return runAction(async () => deleteMembership(await requireRole("ADMIN"), input));
}

export async function createClassAction(input: unknown) {
  return runAction(async () => createClass(await requireRole("ADMIN"), input));
}
export async function updateClassAction(input: unknown) {
  return runAction(async () => updateClass(await requireRole("ADMIN"), input));
}
export async function deleteClassAction(input: unknown) {
  return runAction(async () => deleteClass(await requireRole("ADMIN"), input));
}

function finish(result: ActionResult<unknown>): never {
  revalidatePath("/admin");
  redirect(result.ok ? "/admin?updated=1" : `/admin?error=${encodeURIComponent(result.code)}`);
}

export async function createUserFormAction(formData: FormData): Promise<void> {
  finish(await adminCreateUserAction({ email: formData.get("email"), fullName: formData.get("fullName"), password: formData.get("password"), role: formData.get("role") }));
}

export async function updateUserFormAction(formData: FormData): Promise<void> {
  finish(await adminUpdateUserAction({ userId: formData.get("userId"), fullName: formData.get("fullName"), role: formData.get("role"), isActive: formData.get("isActive") === "true" }));
}

export async function deleteUserFormAction(formData: FormData): Promise<void> {
  finish(await adminDeleteUserAction({ userId: formData.get("userId") }));
}

export async function createClassFormAction(formData: FormData): Promise<void> {
  finish(await createClassAction({ trainerId: formData.get("trainerId"), title: formData.get("title"), description: formData.get("description") || undefined, startsAt: formData.get("startsAt"), endsAt: formData.get("endsAt"), capacity: Number(formData.get("capacity")) }));
}

export async function deleteClassFormAction(formData: FormData): Promise<void> {
  finish(await deleteClassAction({ classId: formData.get("classId") }));
}

export async function createMembershipFormAction(formData: FormData): Promise<void> {
  finish(await createMembershipAction({ memberId: formData.get("memberId"), plan: formData.get("plan"), status: formData.get("status"), startsAt: formData.get("startsAt"), endsAt: formData.get("endsAt") }));
}
