"use server";

import { runAction } from "@/lib/action-result";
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
