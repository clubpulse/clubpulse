import fs from 'fs';
import path from 'path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { allowedRoles, pickRole } from '@/lib/club-dashboard/access';
import { clubDashboardEnabled, isPreviewBuild } from '@/lib/club-dashboard/flag';
import { AGE_GROUP_SERIES, COACHES, PLAYERS } from '@/lib/club-dashboard/fixtures';
import { assertAllowed, RULES } from '@/lib/club-dashboard/guard';
import { loadAdmin, loadAgeGroupCoach, loadClubDashboard, loadHeadCoach, loadWelfareOfficer } from '@/lib/club-dashboard/loaders';
import { AGE_GROUPS, DASHBOARD_ROLES, type DashboardRole } from '@/lib/club-dashboard/types';
import { ClubDashboard } from '@/components/club-dashboard/ClubDashboard';

const keysOf = (v: unknown, out = new Set<string>()): Set<string> => {
  if (Array.isArray(v)) v.forEach((x) => keysOf(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { out.add(k.toLowerCase()); keysOf(x, out); }
  return out;
};
const text = (v: unknown) => JSON.stringify(v);

describe('flag', () => {
  const env = { ...process.env };
  afterEach(() => { process.env = { ...env }; });
  it('is off unless exactly "true"', () => {
    delete process.env.CLUB_DASHBOARD_ENABLED;
    expect(clubDashboardEnabled()).toBe(false);
    for (const v of ['1', 'TRUE', 'yes', ' true', 'false']) { process.env.CLUB_DASHBOARD_ENABLED = v; expect(clubDashboardEnabled()).toBe(false); }
    process.env.CLUB_DASHBOARD_ENABLED = 'true';
    expect(clubDashboardEnabled()).toBe(true);
  });
  it('is a preview build off production only', () => {
    process.env.VERCEL_ENV = 'production'; expect(isPreviewBuild()).toBe(false);
    process.env.VERCEL_ENV = 'preview'; expect(isPreviewBuild()).toBe(true);
    delete process.env.VERCEL_ENV;
    (process.env as Record<string, string>).NODE_ENV = 'production'; expect(isPreviewBuild()).toBe(false);
  });
});

describe('who may open which view', () => {
  it('gives a preview every view and production only the club roles', () => {
    expect(allowedRoles({ preview: true, memberRoles: [] })).toEqual(DASHBOARD_ROLES);
    expect(allowedRoles({ preview: false, memberRoles: ['club_admin'] })).toEqual(['admin']);
    expect(allowedRoles({ preview: false, memberRoles: ['coach'] })).toEqual(['age_group_coach']);
    expect(allowedRoles({ preview: false, memberRoles: ['member', 'volunteer'] })).toEqual([]);
  });
  it('never opens a view that is not allowed, even when asked for', () => {
    expect(pickRole('welfare_officer', ['admin'])).toBe('admin');
    expect(pickRole('head_coach', [])).toBeNull();
    expect(pickRole('admin', DASHBOARD_ROLES)).toBe('admin');
  });
});

describe('fixtures', () => {
  it('are anonymous', () => {
    for (const p of PLAYERS) expect(p.label).toMatch(/^Player [A-Z]$/);
    for (const c of COACHES) expect(c.label).toMatch(/^Coach [A-Z]$/);
    expect(loadHeadCoach().clubName).toBe('Example Cricket Club');
  });
});

describe('every view', () => {
  it.each(DASHBOARD_ROLES)('%s says it is example data', (role) => {
    expect(loadClubDashboard(role).exampleData).toBe(true);
  });
  it.each(DASHBOARD_ROLES)('%s passes its own guard', (role) => {
    expect(() => assertAllowed(role, loadClubDashboard(role))).not.toThrow();
  });
  it('the guard throws when a forbidden field is added', () => {
    const bad = { ...loadAdmin(), players: [{ label: 'Player A' }] } as never;
    expect(() => assertAllowed('admin', bad)).toThrow(/not allowed/);
    const leak = { ...loadHeadCoach(), coachActivity: [{ coach: 'Player B' }] } as never;
    expect(() => assertAllowed('head_coach', leak)).toThrow(/player label/);
  });
});

describe('admin loader', () => {
  const v = loadAdmin();
  it('has no player-level rows or player names', () => {
    expect(text(v)).not.toMatch(/Player [A-Z]\b/);
    const keys = keysOf(v);
    for (const k of RULES.admin.forbiddenKeys) expect(keys.has(k)).toBe(false);
  });
  it('holds only counts and the plan', () => {
    expect(Object.keys(v).sort()).toEqual(['activeUsers', 'asOf', 'clubName', 'exampleData', 'membership', 'plan', 'role', 'usage']);
  });
});

describe('welfare loader', () => {
  const v = loadWelfareOfficer();
  it('has no technique or performance fields', () => {
    const keys = keysOf(v);
    for (const k of RULES.welfare_officer.forbiddenKeys) expect(keys.has(k)).toBe(false);
  });
  it('shows flags, consent progress and the alert log', () => {
    expect(v.flags.length).toBeGreaterThan(0);
    expect(v.ageVerification.total).toBeGreaterThan(0);
    expect(v.alertLog.length).toBeGreaterThan(0);
    expect(v.filmingConsent.granted + v.filmingConsent.pending + v.filmingConsent.declined).toBe(v.filmingConsent.total);
  });
});

describe('head coach loader', () => {
  const v = loadHeadCoach();
  it('has no individual player and no welfare data', () => {
    expect(text(v)).not.toMatch(/Player [A-Z]\b/);
    const keys = keysOf(v);
    for (const k of RULES.head_coach.forbiddenKeys) expect(keys.has(k)).toBe(false);
  });
  it('has eight weeks of 0 to 100 pillar scores and no Community series', () => {
    expect(v.trend).toHaveLength(8);
    for (const t of v.trend) { expect(Object.keys(t).sort()).toEqual(['academy', 'technique', 'week', 'wellness']); for (const n of [t.technique, t.wellness, t.academy]) { expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(100); } }
  });
  it('calls an age group improving only on a real four-week gain', () => {
    expect(v.ageGroups.map((g) => g.ageGroup)).toEqual(AGE_GROUPS);
    for (const g of v.ageGroups) {
      const s = AGE_GROUP_SERIES[g.ageGroup].series;
      expect(g.change4Weeks).toBe(s[s.length - 1] - s[s.length - 5]);
      expect(g.status).toBe(g.change4Weeks >= 2 ? 'improving' : 'stalling');
    }
    expect(v.totals.improving + v.totals.stalling).toBe(4);
  });
});

describe('age-group coach loader', () => {
  const v = loadAgeGroupCoach('U13');
  it('returns the own squad only', () => {
    const own = PLAYERS.filter((p) => p.ageGroup === 'U13').map((p) => p.label).sort();
    expect(v.players.map((p) => p.label).sort()).toEqual(own);
    const others = PLAYERS.filter((p) => p.ageGroup !== 'U13').map((p) => p.label);
    for (const o of others) expect(text(v)).not.toContain(o);
  });
  it('a different squad gets a different squad, and an unknown one gets nobody', () => {
    expect(loadAgeGroupCoach('U15').players.map((p) => p.label)).not.toContain('Player A');
    expect(loadAgeGroupCoach('nope' as never).players).toEqual([]);
  });
  it('gives low confidence no score and no flag', () => {
    const low = v.players.filter((p) => p.confidence === 'low');
    expect(low.length).toBeGreaterThan(0);
    for (const p of low) { expect(p.score).toBeNull(); expect(v.workWith.map((w) => w.label)).not.toContain(p.label); }
    for (const w of v.workWith) expect(v.players.find((p) => p.label === w.label)?.confidence).not.toBe('low');
    expect(v.workWith.length).toBeLessThanOrEqual(3);
  });
  it('has no welfare, consent or injury detail', () => {
    const keys = keysOf(v);
    for (const k of RULES.age_group_coach.forbiddenKeys) expect(keys.has(k)).toBe(false);
    expect(text(v)).not.toMatch(/shoulder|ankle|welfare check|guardian/i);
  });
  it('counts drills and availability from its own squad', () => {
    expect(v.drills.set).toBe(v.players.reduce((n, p) => n + p.drillsSet, 0));
    expect(v.availability.available + v.availability.doubtful + v.availability.unavailable).toBe(v.squadSize);
  });
});

describe('rendered views', () => {
  const html = (role: DashboardRole, switcher = false) => renderToStaticMarkup(createElement(ClubDashboard, { view: loadClubDashboard(role), allowed: DASHBOARD_ROLES, showSwitcher: switcher }));
  it.each(DASHBOARD_ROLES)('%s shows the EXAMPLE DATA badge and Community as off', (role) => {
    const h = html(role);
    expect(h).toMatch(/Example data/);
    expect(h).toMatch(/Off until moderation exists|off until moderation exists/);
  });
  it('shows the role switcher only when asked', () => {
    expect(html('admin')).not.toMatch(/Preview only/);
    expect(html('admin', true)).toMatch(/Preview only/);
  });
  it('admin html has no player labels and welfare html has no scores', () => {
    expect(html('admin')).not.toMatch(/Player [A-Z]\b/);
    expect(html('welfare_officer')).not.toMatch(/Squad average|confidence|Drills/i);
  });
  it.each(DASHBOARD_ROLES)('%s avoids words the brand does not use', (role) => {
    expect(html(role)).not.toMatch(/volunteer|match.?day|free for players/i);
  });
});

describe('source', () => {
  it('does not name real clubs or read production tables', () => {
    const files = ['loaders.ts', 'fixtures.ts', 'guard.ts', 'access.ts'].map((f) => fs.readFileSync(path.join(__dirname, '../lib/club-dashboard', f), 'utf8'));
    for (const f of files) expect(f).not.toMatch(/\.from\(|createClient|createAdminClient/);
  });
  it('keeps the migration a draft with row level security on every table', () => {
    const sql = fs.readFileSync(path.join(__dirname, '../../supabase/migrations/20261130000001_club_dashboard.sql'), 'utf8');
    expect(sql).toMatch(/NOT APPLIED/);
    const tables = [...sql.matchAll(/CREATE TABLE IF NOT EXISTS public\.(\w+)/g)].map((m) => m[1]);
    expect(tables.length).toBeGreaterThanOrEqual(9);
    for (const t of tables) expect(sql).toContain(`ALTER TABLE public.${t} ENABLE ROW LEVEL SECURITY;`);
    expect(sql).not.toMatch(/TO anon|GRANT[^;]*anon/);
  });
});
