"use server";

import { runAction } from "@/lib/action-result";
import { requireSession } from "@/lib/auth/session";
import { listMyMemberships } from "@/lib/data/memberships";
import { getMyProfile, updateMyProfile } from "@/lib/data/users";

export async function getMyProfileAction() {
  return runAction(async () => getMyProfile(await requireSession()));
}

export async function updateMyProfileAction(input: unknown) {
  return runAction(async () => updateMyProfile(await requireSession(), input));
}

export async function listMyMembershipsAction() {
  return runAction(async () => listMyMemberships(await requireSession()));
}
