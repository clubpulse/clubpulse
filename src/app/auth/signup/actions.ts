"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { ensureXiLink } from "@/lib/xi/link";
import { ageOn, isPlausibleDob } from "@/lib/community/age";
import { requestGuardianConsent } from "@/lib/community/guardian-consent";

type Role = "player" | "volunteer" | "parent" | "coach";

type CompleteSignupInput = {
  userId: string;
  fullName: string;
  email: string;
  roles: Role[];
  dateOfBirth?: string;
  guardianEmail?: string;
};

type CompleteSignupResult =
  | { success: true }
  | { success: false; error: string };

export async function completeSignup({
  userId,
  fullName,
  email,
  roles,
  dateOfBirth,
  guardianEmail,
}: CompleteSignupInput): Promise<CompleteSignupResult> {
  if (!userId || !fullName || !email || roles.length === 0) {
    return { success: false, error: "Missing required fields" };
  }

  const under18 = isPlausibleDob(dateOfBirth) && (ageOn(dateOfBirth) ?? 99) < 18;
  if (under18) {
    const guardian = typeof guardianEmail === "string" ? guardianEmail.trim() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guardian)) {
      return { success: false, error: "Under 18s need a parent or guardian email address." };
    }
  }

  // This action uses the service role key and bypasses RLS entirely, so we
  // must confirm the caller is actually signed in as the user they claim to
  // be — otherwise anyone could write a profile/roles row for any userId.
  const authedClient = await createServerClient();
  const {
    data: { user },
  } = await authedClient.auth.getUser();

  if (!user || user.id !== userId) {
    return { success: false, error: "Unauthorized" };
  }

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Admin client unavailable",
    };
  }

  const displayName = fullName.split(" ")[0];

  const { error: profileError } = await admin.from("profiles").upsert({
    id: userId,
    full_name: fullName,
    display_name: displayName,
    email,
    // Only a believable date is kept; without one the Community stays closed until it is added
    ...(isPlausibleDob(dateOfBirth) ? { date_of_birth: dateOfBirth } : {}),
  });

  if (profileError) {
    return {
      success: false,
      error: `Could not create profile: ${profileError.message}`,
    };
  }

  const { error: rolesError } = await admin.from("user_roles").insert(
    roles.map((role, index) => ({
      user_id: userId,
      role,
      is_primary: index === 0,
    }))
  );

  if (rolesError) {
    return {
      success: false,
      error: `Could not save roles: ${rolesError.message}`,
    };
  }

  // ── Provision The XI account (silent, non-blocking) ───────────────────────
  // Every role can have one (rewards wallet, fantasy points, contests). Under-18s are not provisioned here: The XI
  // has prize contests for adults, so a junior is only ever linked after the parental-consent lock has cleared.
  // Anyone missed (XI down, or an existing account) links on their first "Open The XI" tap.
  if (!under18) {
    await ensureXiLink(userId, email);
  }

  if (under18) {
    const sent = await requestGuardianConsent(userId, guardianEmail);
    if (!sent.success) return sent;
  }

  return { success: true };
}
