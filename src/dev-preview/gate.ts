// Decides whether the synthetic-fixture preview may render.
//
// Allowed: local development, and Vercel PREVIEW deployments of a branch whose name starts with "preview/".
// Never allowed: any production deployment (VERCEL_ENV "production"), and any build outside those two cases.
// This is deliberately not an environment variable that someone could set by mistake: it keys on values that
// Vercel itself sets for each deployment. The preview/ branch is never merged; main stays 404.
export function devPreviewAllowed(env: Record<string, string | undefined>): boolean {
  if (env.VERCEL_ENV === 'production') return false;
  if (env.NODE_ENV !== 'production') return true;
  return env.VERCEL_ENV === 'preview' && (env.VERCEL_GIT_COMMIT_REF ?? '').startsWith('preview/');
}
