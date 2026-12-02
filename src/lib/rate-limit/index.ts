import { NextResponse } from 'next/server';
import { policyFor, clientIp, type Limit } from './policies';

export type Verdict = { allowed: true } | { allowed: false; retryAfter: number };
export type Hit = (key: string, limit: Limit) => Promise<Verdict>;

// Fallback when the database counter is unreachable (local dev, tests): per-instance memory.
// Slower to trip than the shared counter, but never blocks everyone because a call failed.
const memory = new Map<string, { start: number; hits: number }>();
export function memoryHit(key: string, { limit, windowSeconds }: Limit, now = Date.now()): Verdict {
  const windowMs = windowSeconds * 1000;
  const start = Math.floor(now / windowMs) * windowMs;
  const row = memory.get(key);
  const hits = row && row.start === start ? row.hits + 1 : 1;
  memory.set(key, { start, hits });
  if (memory.size > 5000) for (const [k, v] of memory) if (v.start < now - windowMs) memory.delete(k);
  return hits <= limit ? { allowed: true } : { allowed: false, retryAfter: Math.max(1, Math.ceil((start + windowMs - now) / 1000)) };
}

// One line per server instance. A missing rate_limit_hit (migration not applied) would otherwise
// fall back to memory on every request and never show up in the Vercel logs.
let reportedDatabaseFailure = false;

function failureDetail(reason: unknown): string {
  if (reason instanceof Error) return reason.message;
  if (reason && typeof reason === 'object' && 'message' in reason && typeof reason.message === 'string') return reason.message;
  return 'no error message';
}

function reportDatabaseFailure(reason: unknown): void {
  if (reportedDatabaseFailure) return;
  reportedDatabaseFailure = true;
  console.error(
    '[rate-limit] shared counter failed; using per-instance memory until this instance restarts. A missing rate_limit_hit function means migration 20261130000004_rate_limit is not applied.',
    failureDetail(reason),
  );
}

/** Shared counter in Postgres (rate_limit_hit, service role only). Falls back to memory on any error. */
export const databaseHit: Hit = async (key, limit) => {
  try {
    const { createAdminClient } = await import('@/lib/supabase/admin');
    const { data, error } = await createAdminClient().rpc('rate_limit_hit', {
      p_key: key, p_limit: limit.limit, p_window_seconds: limit.windowSeconds,
    });
    const row = Array.isArray(data) ? data[0] : data;
    if (error || !row) {
      if (error) reportDatabaseFailure(error);
      return memoryHit(key, limit);
    }
    return row.allowed ? { allowed: true } : { allowed: false, retryAfter: Number(row.retry_after) || limit.windowSeconds };
  } catch (err) {
    reportDatabaseFailure(err);
    return memoryHit(key, limit);
  }
};

export function tooManyRequests(retryAfter: number) {
  return NextResponse.json(
    { error: 'Too many requests. Wait a moment and try again.' },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } },
  );
}

/**
 * Applies the matching policy to a request. Returns a 429 response when a limit is hit, otherwise null.
 * `userId` is the signed-in user, if any, for the per-account limit.
 */
export async function enforceRateLimit(
  req: { method: string; nextUrl: { pathname: string }; headers: Pick<Headers, 'get'> },
  userId: string | null,
  hit: Hit = databaseHit,
): Promise<NextResponse | null> {
  const policy = policyFor(req.nextUrl.pathname, req.method);
  if (!policy) return null;
  const checks: Array<[string, Limit]> = [[`${policy.name}:ip:${clientIp(req.headers)}`, policy.ip]];
  if (policy.account && userId) checks.push([`${policy.name}:user:${userId}`, policy.account]);
  for (const [key, limit] of checks) {
    const verdict = await hit(key, limit);
    if (!verdict.allowed) return tooManyRequests(verdict.retryAfter);
  }
  return null;
}
