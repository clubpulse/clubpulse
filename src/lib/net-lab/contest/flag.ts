// The Net Lab contest is invisible unless this is set to exactly "true" (Vercel environment, read at build time).
// Phase 1 ships behind it: the page 404s, there is no menu link, and the API routes refuse.
export const flags = {
  contest: (): boolean => process.env.NEXT_PUBLIC_NETLAB_CONTEST_ENABLED === 'true',
};
