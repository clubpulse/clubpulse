import { NextResponse, type NextRequest } from "next/server";
import { httpsRedirectUrl } from "@/lib/http/https";
import { redirectWithCookies, updateSession } from "@/lib/supabase/middleware";
import { enforceRateLimit } from "@/lib/rate-limit";
import { isParkedPath } from "@/lib/nav/menu";

// Login-only gate. Role checks (club admin / merchant) live in the (admin) layout
// and in each API route, never here.
const PROTECTED_PATHS = [
  "/dashboard",
  "/admin",
  "/profile",
  "/onboarding",
  "/sessions",
  "/marketplace",
  "/companion",
  "/wallet",
];

export async function proxy(request: NextRequest) {
  const secure = httpsRedirectUrl(request.headers, request.url);
  if (secure) return NextResponse.redirect(secure, 308);

  // Lets requireUser() send logged-out visitors back to where they were headed.
  request.headers.set("x-pathname", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  // Abuse protection: per-address and per-account limits on sign-in hand-offs and expensive or public routes
  const limited = await enforceRateLimit(request, user?.id ?? null);
  if (limited) return limited;

  // Pages parked for launch (Fixtures, club payments, extra tabs) are not opened by typing the address. Their code
  // stays; the flags in src/lib/flags.ts bring them back.
  if (!pathname.startsWith("/api/") && isParkedPath(pathname)) {
    return redirectWithCookies(new URL("/dashboard", request.url), response);
  }

  const isProtected = PROTECTED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  if (isProtected && !user) {
    const signInUrl = new URL("/auth/sign-in", request.url);
    signInUrl.searchParams.set("redirectTo", pathname);
    return redirectWithCookies(signInUrl, response);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
