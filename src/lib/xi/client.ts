/**
 * The XI API client — server-side only.
 *
 * All calls go through this module so the API key never reaches the browser.
 * Environment variables:
 *   XI_API_BASE_URL  — defaults to https://www.the-xi.app (set it only to override)
 *   XI_API_KEY       — shared secret issued by The XI (Bearer token)
 *
 * Endpoints on The XI (all under /api/xi, all Bearer XI_API_KEY):
 *   POST /api/xi/users/create          200/201/409 with xi_user_id all mean "linked"
 *   POST /api/xi/matches/performance   flat JSON, idempotent on (xi_user_id, match_id)
 *   GET  /api/xi/users/:xiUserId/wallet
 *   POST /api/xi/sso/token             60 s single-use launch URL
 *
 * Every function resolves to null on failure and never throws: The XI being down
 * must never break a SHIFTUP flow.
 */

export const XI_DEFAULT_BASE_URL = 'https://www.the-xi.app';

export interface XiCreateUserInput {
  /** The SHIFTUP user id. Sent as both shiftup_user_id and clubpulse_user_id (older XI builds only read the latter). */
  shiftup_user_id: string;
  name: string;
  email: string;
}

export interface XiCreateUserResult {
  xi_user_id: string;
  already_existed: boolean;
}

/** The flat schema The XI expects. */
export interface XiPerformanceInput {
  xi_user_id: string;
  match_id: string;
  match_date: string;            // YYYY-MM-DD
  opposition?: string;
  runs_scored?: number;
  balls_faced?: number;
  fours?: number;
  sixes?: number;
  overs_bowled?: number;         // cricket notation, e.g. 3.4
  runs_conceded?: number;
  wickets?: number;
  catches?: number;
  run_outs?: number;
  stumpings?: number;
  player_of_match?: boolean;
}

export interface XiPerformanceResult {
  fantasy_points: number;
  rewards_points: number;
  new_wallet_balance: number;
  tier_multiplier: number;
  breakdown: { batting: number; bowling: number; fielding: number; bonuses: number };
  already_recorded?: boolean;
  rewards_delta?: number;
}

export interface XiWalletResult {
  balance: number;
  tier: 'bronze' | 'silver' | 'gold';
  tier_multiplier: number;
  lifetime_earned: number;
}

export interface XiSsoLinkResult {
  launch_url: string;
  expires_in: number;
}

// ─────────────────────────────────────────────────────────────────────────────

/** The XI's public site, for fallbacks. */
export function xiPublicUrl(): string {
  return (process.env.XI_API_BASE_URL || XI_DEFAULT_BASE_URL).replace(/\/+$/, '');
}

function xiBase(): string {
  return xiPublicUrl();
}

function xiHeaders(): HeadersInit {
  const key = process.env.XI_API_KEY;
  if (!key) throw new Error('XI_API_KEY is not set');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${key}`,
    'X-Client': 'shiftup',
  };
}

async function post<T>(path: string, body: unknown, label: string, accept: number[] = []): Promise<{ status: number; json: T | null } | null> {
  try {
    const res = await fetch(`${xiBase()}${path}`, {
      method: 'POST',
      headers: xiHeaders(),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    const json = (await res.json().catch(() => null)) as T | null;
    if (!res.ok && !accept.includes(res.status)) {
      console.error(`[xi] ${label} failed`, res.status);
      return null;
    }
    return { status: res.status, json };
  } catch (err) {
    console.error(`[xi] ${label} error`, err instanceof Error ? err.message : err);
    return null;
  }
}

/**
 * Provisions (or finds) the player's XI account. 201 = created, 200 = already there, and a 409 that still carries an
 * xi_user_id (older XI builds) counts as success too. The caller stores xi_user_id on the profile to link the account.
 */
export async function xiCreateUser(input: XiCreateUserInput): Promise<XiCreateUserResult | null> {
  const r = await post<{ xi_user_id?: string; already_existed?: boolean }>(
    '/api/xi/users/create',
    { shiftup_user_id: input.shiftup_user_id, clubpulse_user_id: input.shiftup_user_id, name: input.name, email: input.email },
    'createUser',
    [409],
  );
  const id = r?.json?.xi_user_id;
  if (!r || typeof id !== 'string' || !id) return null;
  return { xi_user_id: id, already_existed: r.status !== 201 || r.json?.already_existed === true };
}

/** Sends one player's performance when a scorecard closes. Safe to repeat: The XI is idempotent per (xi_user_id, match_id). */
export async function xiSyncPerformance(input: XiPerformanceInput): Promise<XiPerformanceResult | null> {
  const r = await post<XiPerformanceResult>('/api/xi/matches/performance', input, 'syncPerformance');
  return r?.json ?? null;
}

/** The player's current XI wallet. */
export async function xiGetWallet(xiUserId: string): Promise<XiWalletResult | null> {
  try {
    const res = await fetch(`${xiBase()}/api/xi/users/${encodeURIComponent(xiUserId)}/wallet`, {
      method: 'GET',
      headers: xiHeaders(),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error('[xi] getWallet failed', res.status);
      return null;
    }
    return (await res.json()) as XiWalletResult;
  } catch (err) {
    console.error('[xi] getWallet error', err instanceof Error ? err.message : err);
    return null;
  }
}

/** A 60-second, single-use URL that signs the player straight into The XI. `redirectPath` is a same-site path on The XI. */
export async function xiCreateSsoLink(xiUserId: string, email: string, redirectPath?: string): Promise<XiSsoLinkResult | null> {
  const r = await post<Partial<XiSsoLinkResult>>(
    '/api/xi/sso/token',
    { xi_user_id: xiUserId, email, ...(redirectPath ? { redirect_path: redirectPath } : {}) },
    'createSsoLink',
  );
  const url = r?.json?.launch_url;
  if (typeof url !== 'string' || !url.startsWith('https://')) return null;
  return { launch_url: url, expires_in: r?.json?.expires_in ?? 60 };
}
