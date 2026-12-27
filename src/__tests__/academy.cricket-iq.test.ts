import fs from 'fs';
import path from 'path';
import { IQ_BITES, IQ_PILLARS, IQ_TOTAL, PILLAR_LABEL, bitesIn, biteById, featuredBite, isBiteId, markCheck, practiseHref, readLabel } from '@/lib/academy/cricket-iq';
import { IQ_LIST } from '../../expo/lib/cricketIq';

// An in-memory stand-in for the database
type Row = Record<string, unknown>;
const db: Record<string, Row[]> = {};
const links = new Set<string>();
let ids = 0;

function table(name: string) {
  const filters: Array<(r: Row) => boolean> = [];
  let patch: Row | null = null;
  let inserted: Row[] | null = null;
  let limit = Infinity;
  let orderBy: { col: string; ascending: boolean } | null = null;
  const run = () => {
    if (inserted) {
      if (name === 'academy_iq_assignments') {
        const dupe = inserted.some((n) => (db[name] ?? []).some((r) => r.coach_id === n.coach_id && r.player_id === n.player_id && r.bite_id === n.bite_id && !r.completed_at));
        if (dupe) return { data: null, error: { code: '23505', message: 'duplicate' } };
      }
      db[name] = (db[name] ?? []).concat(inserted);
      return { data: inserted, error: null };
    }
    let rows = (db[name] ?? []).filter((r) => filters.every((f) => f(r)));
    if (orderBy) {
      const { col, ascending } = orderBy;
      rows = [...rows].sort((a, b) => String(a[col] ?? '').localeCompare(String(b[col] ?? '')) * (ascending ? 1 : -1));
    }
    if (patch) { rows.forEach((r) => Object.assign(r, patch)); return { data: rows, error: null }; }
    return { data: rows.slice(0, limit), error: null };
  };
  const q: Record<string, unknown> = {};
  q.select = () => q;
  q.eq = (c: string, v: unknown) => { filters.push((r) => r[c] === v); return q; };
  q.in = (c: string, v: unknown[]) => { filters.push((r) => v.includes(r[c])); return q; };
  q.is = (c: string, v: unknown) => { filters.push((r) => (r[c] ?? null) === v); return q; };
  q.order = (c: string, opts?: { ascending?: boolean }) => { orderBy = { col: c, ascending: opts?.ascending !== false }; return q; };
  q.limit = (n: number) => { limit = n; return q; };
  q.insert = (rows: Row | Row[]) => { inserted = (Array.isArray(rows) ? rows : [rows]).map((r) => ({ id: `id-${++ids}`, created_at: '2026-12-20T09:00:00Z', completed_at: null, ...r })); return q; };
  q.update = (p: Row) => { patch = p; return q; };
  q.then = (res: (v: unknown) => unknown) => res(run());
  return q;
}

jest.mock('@/lib/scores/v1', () => ({ awardV1: async () => ({ ok: true, amount: 3 }), ref: { drill: (id: string) => `drill:${id}` } }));
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    rpc: async (_fn: string, a: { p_coach: string; p_player: string }) => ({ data: links.has(`${a.p_coach}:${a.p_player}`), error: null }),
    from: (t: string) => table(t),
  }),
}));

import { assignBite, completeBite, getIq } from '@/lib/academy/iq-service';

beforeEach(() => {
  for (const k of Object.keys(db)) delete db[k];
  links.clear(); ids = 0;
  db.user_roles = [{ user_id: 'coach', role: 'coach' }];
  db.profiles = [{ id: 'coach', full_name: 'Sam Coach', display_name: null }, { id: 'p1', full_name: 'Ava Player', display_name: null }];
});

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{FE0F}\u2014]/u;

describe('Cricket IQ content', () => {
  it('has four pillars with three bites each, twelve in all', () => {
    expect(IQ_BITES).toHaveLength(12);
    expect(IQ_TOTAL).toBe(12);
    for (const p of IQ_PILLARS) expect(bitesIn(p)).toHaveLength(3);
    expect(bitesIn('all')).toHaveLength(12);
    expect(IQ_PILLARS).toEqual(['fielding', 'batting', 'bowling', 'game-awareness']);
  });

  it('keeps every bite complete and short', () => {
    const seen = new Set<string>();
    for (const b of IQ_BITES) {
      expect(b.id).toMatch(/^[a-z0-9-]{1,64}$/);
      expect(seen.has(b.id)).toBe(false); seen.add(b.id);
      expect(b.readSeconds).toBeGreaterThanOrEqual(30);
      expect(b.readSeconds).toBeLessThanOrEqual(45);
      expect(b.rule.length).toBeGreaterThan(10);
      expect(b.cues.length).toBeGreaterThanOrEqual(2);
      expect(b.cues.length).toBeLessThanOrEqual(3);
      expect(b.drill.title.length).toBeGreaterThan(0);
      expect(b.drill.minutes).toBeGreaterThan(0);
      expect(b.drill.steps.length).toBeGreaterThan(0);
      expect(b.check.options).toHaveLength(3);
      expect([0, 1, 2]).toContain(b.check.correctIndex);
      expect(b.check.explanation.length).toBeGreaterThan(5);
      if (b.externalExample) {
        expect(b.externalExample.url.startsWith('https://')).toBe(true);
        expect(b.externalExample.credit.length).toBeGreaterThan(0);
      }
    }
  });

  it('uses no emojis or em-dashes in any copy', () => {
    expect(EMOJI.test(JSON.stringify(IQ_BITES))).toBe(false);
    expect(EMOJI.test(Object.values(PILLAR_LABEL).join(''))).toBe(false);
  });

  it('does not always put the right answer in the same place', () => {
    expect(new Set(IQ_BITES.map((b) => b.check.correctIndex)).size).toBe(3);
  });

  it('looks bites up and formats the read time', () => {
    expect(biteById('own-your-patch')?.pillar).toBe('fielding');
    expect(biteById('nope')).toBeUndefined();
    expect(isBiteId('six-ball-over-plan')).toBe(true);
    expect(isBiteId(42)).toBe(false);
    expect(readLabel({ readSeconds: 35 })).toBe('35s');
  });

  it('links the drill to Net Plan with the focus filled in', () => {
    const href = practiseHref(IQ_BITES[0]);
    expect(href.startsWith('/academy/plan?focus=')).toBe(true);
    expect(decodeURIComponent(href.split('focus=')[1]).length).toBeLessThanOrEqual(200);
  });

  it('marks the ten-second check', () => {
    const b = IQ_BITES[1];
    expect(markCheck(b, b.check.correctIndex)).toBe(true);
    expect(markCheck(b, (b.check.correctIndex + 1) % 3)).toBe(false);
    expect(markCheck(b, 7)).toBeNull();
    expect(markCheck(b, 'x')).toBeNull();
  });
});

describe('featured bite of the day', () => {
  it('is the same all day and changes the next day', () => {
    expect(featuredBite('2026-12-20').id).toBe(featuredBite('2026-12-20').id);
    expect(featuredBite('2026-12-20').id).not.toBe(featuredBite('2026-12-21').id);
  });
  it('rotates through all twelve bites', () => {
    const ids12 = new Set<string>();
    for (let d = 1; d <= 12; d++) ids12.add(featuredBite(`2026-12-${String(d).padStart(2, '0')}`).id);
    expect(ids12.size).toBe(12);
  });
});

describe('completing a bite', () => {
  it('saves the first finish and tells the player how the check went', async () => {
    const b = biteById('own-your-patch')!;
    const res = await completeBite('p1', b.id, b.check.correctIndex);
    expect(res).toMatchObject({ ok: true, correct: true, correctIndex: b.check.correctIndex });
    expect(db.academy_iq_progress).toHaveLength(1);
    expect(db.academy_iq_progress[0]).toMatchObject({ user_id: 'p1', bite_id: b.id, check_correct: true });
  });

  it('never takes a right answer back, and keeps one row', async () => {
    const b = biteById('own-your-patch')!;
    await completeBite('p1', b.id, b.check.correctIndex);
    const again = await completeBite('p1', b.id, (b.check.correctIndex + 1) % 3);
    expect(again).toMatchObject({ ok: true, correct: false });
    expect(db.academy_iq_progress).toHaveLength(1);
    expect(db.academy_iq_progress[0].check_correct).toBe(true);
  });

  it('records a wrong first answer as done but not correct', async () => {
    const b = biteById('six-ball-over-plan')!;
    await completeBite('p1', b.id, (b.check.correctIndex + 1) % 3);
    expect(db.academy_iq_progress[0]).toMatchObject({ bite_id: b.id, check_correct: false });
  });

  it('rejects an unknown bite or a bad answer', async () => {
    expect(await completeBite('p1', 'nope', 0)).toMatchObject({ ok: false, status: 404 });
    expect(await completeBite('p1', 'own-your-patch', 9)).toMatchObject({ ok: false, status: 400 });
    expect(db.academy_iq_progress ?? []).toHaveLength(0);
  });

  it('finishes a bite a coach had set', async () => {
    links.add('coach:p1');
    await assignBite('coach', 'p1', 'own-your-patch', 'Try this');
    await completeBite('p1', 'own-your-patch', 0);
    expect(db.academy_iq_assignments[0].completed_at).toBeTruthy();
    expect((await getIq('p1')).assignments).toHaveLength(0);
  });
});

describe('coach assignment', () => {
  it('lets a linked coach set a bite with a clipped note', async () => {
    links.add('coach:p1');
    const res = await assignBite('coach', 'p1', 'picking-length-early', `  ${'x'.repeat(300)}  `);
    expect(res).toEqual({ ok: true });
    expect((db.academy_iq_assignments[0].note as string).length).toBe(200);
    const iq = await getIq('p1');
    expect(iq.assignments).toHaveLength(1);
    expect(iq.assignments[0]).toMatchObject({ biteId: 'picking-length-early', coachName: 'Sam Coach' });
  });

  it('turns away a coach who is not linked to the player', async () => {
    const res = await assignBite('coach', 'p1', 'own-your-patch', '');
    expect(res).toMatchObject({ ok: false, status: 403 });
    expect(db.academy_iq_assignments ?? []).toHaveLength(0);
  });

  it('turns away someone who is not a coach', async () => {
    links.add('p1:p1');
    const res = await assignBite('p1', 'p1', 'own-your-patch', '');
    expect(res).toMatchObject({ ok: false, status: 403 });
  });

  it('checks the bite and the player, and refuses a duplicate open set', async () => {
    links.add('coach:p1');
    expect(await assignBite('coach', 'p1', 'nope', '')).toMatchObject({ ok: false, status: 400 });
    expect(await assignBite('coach', '', 'own-your-patch', '')).toMatchObject({ ok: false, status: 400 });
    expect(await assignBite('coach', 'p1', 'own-your-patch', '')).toEqual({ ok: true });
    expect(await assignBite('coach', 'p1', 'own-your-patch', '')).toMatchObject({ ok: false, status: 409 });
  });
});

describe('today state', () => {
  it('returns finished ids, today\'s featured bite and the total', async () => {
    await completeBite('p1', 'own-your-patch', 0);
    const iq = await getIq('p1', '2026-12-20');
    expect(iq.completed).toEqual(['own-your-patch']);
    expect(iq.featuredId).toBe(featuredBite('2026-12-20').id);
    expect(iq.total).toBe(12);
  });

  it('still lists an older open assignment after twenty newer completed ones', async () => {
    db.academy_iq_assignments = [
      { id: 'open-old', coach_id: 'coach', player_id: 'p1', bite_id: 'own-your-patch', note: 'Keep this', created_at: '2026-12-01T09:00:00Z', completed_at: null },
      ...Array.from({ length: 20 }, (_, i) => ({
        id: `done-${i}`, coach_id: 'coach', player_id: 'p1', bite_id: 'picking-length-early', note: null,
        created_at: `2026-12-${String(i + 2).padStart(2, '0')}T09:00:00Z`, completed_at: '2026-12-21T09:00:00Z',
      })),
    ];
    const iq = await getIq('p1');
    expect(iq.assignments.map((a) => a.id)).toEqual(['open-old']);
    expect(iq.assignments[0]).toMatchObject({ biteId: 'own-your-patch', note: 'Keep this', coachName: 'Sam Coach' });
  });
});

describe('API route', () => {
  it('does not answer a player who is not signed in', async () => {
    jest.resetModules();
    jest.doMock('@/lib/supabase/request-auth', () => ({ getRequestAuth: async () => ({ user: null }) }));
    const { GET, POST } = await import('@/app/api/academy/iq/route');
    const { NextRequest } = await import('next/server');
    expect((await GET(new NextRequest('http://localhost/api/academy/iq'))).status).toBe(401);
    expect((await POST(new NextRequest('http://localhost/api/academy/iq', { method: 'POST', body: '{}' }))).status).toBe(401);
  });

  it('routes the two actions and nothing else', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'src/app/api/academy/iq/route.ts'), 'utf8');
    expect(src).toContain("'complete'");
    expect(src).toContain("'assign'");
    expect(src).toContain('Unknown action');
    expect(src).toContain('refuseIfLocked');
  });
});

describe('migration and wiring', () => {
  const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

  it('guards both tables with row level security and linked coach checks', () => {
    const sql = read('supabase/migrations/20261220000001_academy_cricket_iq.sql');
    for (const t of ['academy_iq_progress', 'academy_iq_assignments']) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS public.${t}`);
      expect(sql).toContain(`ALTER TABLE public.${t} ENABLE ROW LEVEL SECURITY`);
    }
    expect(sql).toContain('is_linked_coach((SELECT auth.uid())');
    expect(sql).not.toMatch(/GRANT ALL ON public\.academy_iq_\w+ TO (anon|authenticated)/);
  });

  it('puts Cricket IQ in the Academy pill bar on web and phone', () => {
    expect(read('src/lib/nav/hubs.ts')).toContain("seg('cricket-iq', 'Cricket IQ', '/academy/iq')");
    expect(read('expo/lib/hubs.ts')).toContain("seg('cricket-iq', 'Cricket IQ', '/academy/iq')");
  });

  it('keeps the phone bite list in step with the website', () => {
    expect(IQ_LIST.map((b) => [b.id, b.pillar, b.title])).toEqual(IQ_BITES.map((b) => [b.id, b.pillar, b.title]));
  });

  it('opens any outside example in a new tab safely, and never hosts video', () => {
    const src = read('src/components/academy/iq/IqBite.tsx');
    expect(src).toContain('target="_blank"');
    expect(src).toContain('rel="noopener noreferrer"');
    expect(src).not.toContain('<video');
  });

  it('shows today\'s bite on Academy Home and lets coaches set bites', () => {
    expect(read('src/components/academy/v1/AcademyHome.tsx')).toContain('Today&apos;s Cricket IQ');
    expect(read('src/components/academy/CoachDesk.tsx')).toContain('CoachIqAssign');
    expect(read('expo/app/academy-coach.tsx')).toContain('CoachIqAssign');
  });
});
