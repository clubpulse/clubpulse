// Which requests are limited, and by how much. The proxy applies the first matching policy.
// "ip" counts every caller from one address; "account" counts a signed-in user across addresses.

export type Limit = { limit: number; windowSeconds: number };
export type Policy = {
  name: string;
  /** Path prefix. A trailing slash matches the folder only. */
  prefix: string;
  methods: readonly string[];
  ip: Limit;
  account?: Limit;
};

const WRITE = ['POST', 'PUT', 'PATCH', 'DELETE'] as const;

export const POLICIES: readonly Policy[] = [
  // Our own auth routes: magic-link / OTP exchange, app session hand-off, sign-out, confirm links.
  // Not the sign-in pages themselves: a club on one shared Wi-Fi address must still be able to open them.
  ...['/auth/callback', '/auth/confirm', '/auth/app-session', '/auth/signout'].map((prefix): Policy => (
    { name: 'auth', prefix, methods: ['GET', 'POST'], ip: { limit: 60, windowSeconds: 600 } }
  )),
  // Public forms
  { name: 'enquiries', prefix: '/api/enquiries', methods: ['POST'], ip: { limit: 5, windowSeconds: 3600 } },
  // Expensive: AI calls, report generation
  { name: 'ai', prefix: '/api/ai/', methods: ['POST', 'GET'], ip: { limit: 60, windowSeconds: 600 }, account: { limit: 30, windowSeconds: 600 } },
  { name: 'analysis', prefix: '/api/analysis/', methods: ['POST'], ip: { limit: 60, windowSeconds: 600 }, account: { limit: 30, windowSeconds: 600 } },
  // Money and rewards
  { name: 'scores', prefix: '/api/scores/', methods: WRITE, ip: { limit: 60, windowSeconds: 600 }, account: { limit: 30, windowSeconds: 600 } },
  { name: 'rewards', prefix: '/api/rewards/', methods: WRITE, ip: { limit: 60, windowSeconds: 600 }, account: { limit: 30, windowSeconds: 600 } },
  // Social features that can be spammed
  { name: 'community', prefix: '/api/community/', methods: WRITE, ip: { limit: 120, windowSeconds: 600 }, account: { limit: 60, windowSeconds: 600 } },
];

export function policyFor(pathname: string, method: string): Policy | null {
  const verb = method.toUpperCase();
  return POLICIES.find((p) => (pathname === p.prefix.replace(/\/$/, '') || pathname.startsWith(p.prefix)) && p.methods.includes(verb)) ?? null;
}

/** Address of the caller. Vercel sets x-real-ip and rewrites x-forwarded-for, so a caller cannot choose these. */
export function clientIp(headers: Pick<Headers, 'get'>): string {
  return headers.get('x-real-ip')?.trim() || headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}
