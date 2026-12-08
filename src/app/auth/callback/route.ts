import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { ensureProfileAndRoles, isMissingVerifier } from "@/lib/auth/onboarding";
import { hasSocialIdentity, providerEmailUnverified } from "@/lib/auth/social-identity";
import { needsSocialOnboarding } from "@/lib/auth/social";
import { safeRedirect } from "@/lib/utils/redirect";

// Handles OAuth / PKCE (?code=) and email links (?token_hash=&type=). A first Google or Apple sign-in is sent on to
// /auth/onboarding for roles and a date of birth (see src/lib/auth/social.ts) before it reaches the dashboard.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeRedirect(searchParams.get("next"));

  const failure = (detail: string) => {
    console.error("[auth/callback] verification failed:", detail);
    // The link was opened in a different browser from the one that signed up, so the PKCE code verifier is not
    // here. Supabase has already confirmed the email by this point: say so, and let them sign in with their password.
    if (isMissingVerifier(detail)) return NextResponse.redirect(`${origin}/auth/sign-in?confirmed=1`);
    return NextResponse.redirect(
      `${origin}/auth/sign-in?error=auth-code-error&detail=${encodeURIComponent(detail)}`
    );
  };

  // Supabase's /verify endpoint forwards its own errors (e.g. otp_expired) as query params
  const upstreamError = searchParams.get("error_description") ?? searchParams.get("error");
  if (upstreamError) return failure(upstreamError);

  const supabase = await createClient();
  let target = next;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return failure(error.message);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (error) return failure(error.message);
    if (type === "recovery") target = "/auth/reset-password?mode=update";
  } else {
    return failure("Missing code or token_hash in auth link");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    // Supabase links a Google or Apple sign-in to an existing email account only when the provider says the address
    // is verified. If that ever arrives unverified, the session is dropped rather than trusted.
    if (providerEmailUnverified(user)) {
      await supabase.auth.signOut();
      console.error("[auth/callback] provider email is not verified");
      return NextResponse.redirect(`${origin}/auth/sign-in?error=social-email-unverified`);
    }
    try { await ensureProfileAndRoles(user); }
    catch (e) { console.error("[auth/callback] could not create the profile:", e instanceof Error ? e.message : e); }

    if (hasSocialIdentity(user) && type !== "recovery") {
      try {
        if (await needsSocialOnboarding(user.id)) {
          return NextResponse.redirect(`${origin}/auth/onboarding?next=${encodeURIComponent(target)}`);
        }
      } catch (e) {
        // The dashboard sends an unfinished social account to onboarding too, so a failed lookup here is not a bypass
        console.error("[auth/callback] could not check onboarding:", e instanceof Error ? e.message : e);
      }
    }
  }
  return NextResponse.redirect(`${origin}${target}`);
}
