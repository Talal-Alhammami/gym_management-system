"use server";

import { runAction } from "@/lib/action-result";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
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

export async function updateProfileFormAction(formData: FormData): Promise<void> {
  const result = await updateMyProfileAction({ fullName: formData.get("fullName") });
  revalidatePath("/profile");
  redirect(result.ok ? "/profile?updated=1" : `/profile?error=${encodeURIComponent(result.code)}`);
}
