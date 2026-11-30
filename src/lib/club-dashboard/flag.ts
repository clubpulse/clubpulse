// The club dashboard is off unless CLUB_DASHBOARD_ENABLED is exactly "true" (same style as COMMUNITY_ENABLED).
// To see it in a Vercel preview: set CLUB_DASHBOARD_ENABLED=true for the Preview environment and redeploy.
// Leave it unset in Production.

export const clubDashboardEnabled = (): boolean => process.env.CLUB_DASHBOARD_ENABLED === 'true';

/**
 * True for local development and Vercel previews, false in production. The role switcher, and the right to open any
 * role's view, exist only here: in production a person gets only the views their club role allows.
 */
export function isPreviewBuild(): boolean {
  const vercel = process.env.VERCEL_ENV;
  if (vercel) return vercel !== 'production';
  return process.env.NODE_ENV !== 'production';
}
