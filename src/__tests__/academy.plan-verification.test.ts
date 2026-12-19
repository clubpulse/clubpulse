import { applyDayEdits, canSubmit, statusPill, transition } from '@/lib/academy/plan-status';
import { guidanceLine, parseCoachBuild } from '@/lib/academy/plan-build';
import type { Plan } from '@/lib/academy/logic';

// ── An in-memory stand-in for the database ───────────────────────────────────
type Row = Record<string, unknown>;
const db: Record<string, Row[]> = {};
const links = new Set<string>(); // `${coach}:${player}`
const rpc = jest.fn(async (_fn: string, args: { p_coach: string; p_player: string }) => ({ data: links.has(`${args.p_coach}:${args.p_player}`), error: null }));
let ids = 0;

function table(name: string) {
  const filters: Array<(r: Row) => boolean> = [];
  let patch: Row | null = null;
  let inserted: Row[] | null = null;
  let limit = Infinity;
  const run = () => {
    if (inserted) { db[name] = (db[name] ?? []).concat(inserted); return { data: inserted, error: null }; }
    const rows = (db[name] ?? []).filter((r) => filters.every((f) => f(r)));
    if (patch) { rows.forEach((r) => Object.assign(r, patch)); return { data: rows, error: null }; }
    return { data: rows.slice(0, limit), error: null };
  };
  const q: Record<string, unknown> = {};
  q.select = () => q;
  q.eq = (c: string, v: unknown) => { filters.push((r) => r[c] === v); return q; };
  q.in = (c: string, v: unknown[]) => { filters.push((r) => v.includes(r[c])); return q; };
  q.order = () => q;
  q.limit = (n: number) => { limit = n; return q; };
  q.maybeSingle = async () => ({ data: (run().data as Row[])[0] ?? null, error: null });
  q.single = async () => ({ data: (run().data as Row[])[0] ?? null, error: null });
  q.insert = (rows: Row | Row[]) => { inserted = (Array.isArray(rows) ? rows : [rows]).map((r) => ({ id: `id-${++ids}`, created_at: '2026-12-19T09:00:00Z', ...r })); return q; };
  q.update = (p: Row) => { patch = p; return q; };
  q.then = (res: (v: unknown) => unknown) => res(run());
  return q;
}

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ rpc: (fn: string, a: { p_coach: string; p_player: string }) => rpc(fn, a), from: (t: string) => table(t) }) }));

const aiPlan = jest.fn();
jest.mock('@/lib/academy/plan-ai', () => ({ coachAiPlan: (...a: unknown[]) => aiPlan(...a) }));
jest.mock('@/lib/academy/refine', () => {
  const actual = jest.requireActual('@/lib/academy/refine');
  return { ...actual, gameHintFor: async (id: string) => (id === 'p1' ? { lessonId: 'skills-grip-stance', line: 'Your last clips show a late front foot.', fix: {}, trend: null } : null) };
});

import { approveAndAssign, buildCoachPlan, requestChanges, reviewQueue, submitForVerification, verifyPlan } from '@/lib/academy/plan-verify';

const plan = (n = 3): Plan => ({
  summary: 'A week on playing spin.',
  days: Array.from({ length: n }, (_, i) => ({ day: i + 1, title: `Session ${i + 1}`, minutes: 30, activity: 'Throw the ball against a wall and play each bounce with a straight bat.', lessonId: null, lessonTitle: null })),
});
const request = { focus: 'Playing spin', role: 'batter' as const, sessions: 3, minutes: 30 };

beforeEach(() => {
  for (const k of Object.keys(db)) delete db[k];
  links.clear(); rpc.mockClear(); aiPlan.mockReset(); ids = 0;
  db.user_roles = [{ user_id: 'coach', role: 'coach' }, { user_id: 'coach2', role: 'coach' }];
  db.profiles = [{ id: 'coach', full_name: 'Sam Coach', display_name: null }, { id: 'p1', full_name: 'Ava Player', display_name: null }, { id: 'p2', full_name: 'Ben Player', display_name: null }];
  db.academy_plans = [{ id: 'plan-1', user_id: 'p1', focus: 'Spin', role: 'batter', sessions: 3, minutes: 30, plan: plan(), source: 'ai', created_at: '2026-12-18T09:00:00Z', created_by: 'p1', verification_status: 'draft', requested_coach_id: null }];
});

describe('plan verification states', () => {
  it('moves draft to waiting, then to verified or changes requested', () => {
    expect(transition('draft', { type: 'submit' })).toEqual({ ok: true, to: 'pending_review' });
    expect(transition('changes_requested', { type: 'submit' })).toEqual({ ok: true, to: 'pending_review' });
    expect(transition('pending_review', { type: 'verify' })).toEqual({ ok: true, to: 'verified' });
    expect(transition('pending_review', { type: 'request_changes', note: 'Add a warm up' })).toEqual({ ok: true, to: 'changes_requested' });
  });
  it('refuses moves that skip a step', () => {
    expect(transition('draft', { type: 'verify' }).ok).toBe(false);
    expect(transition('verified', { type: 'submit' }).ok).toBe(false);
    expect(transition('pending_review', { type: 'submit' }).ok).toBe(false);
    expect(transition('draft', { type: 'request_changes', note: 'Add a warm up' }).ok).toBe(false);
  });
  it('needs a note to request changes', () => {
    expect(transition('pending_review', { type: 'request_changes', note: '  ' }).ok).toBe(false);
  });
  it('words the pill for each state', () => {
    expect(statusPill('draft').label).toBe('AI Draft');
    expect(statusPill('pending_review', 'Sam').label).toBe('Waiting for coach');
    expect(statusPill('verified', 'Sam')).toMatchObject({ label: 'Coach Verified', tone: 'lime', detail: 'Verified by Sam' });
    expect(statusPill('changes_requested').label).toBe('Changes requested');
    expect(canSubmit('draft') && canSubmit('changes_requested') && !canSubmit('verified') && !canSubmit('pending_review')).toBe(true);
  });
});

describe('coach builder input', () => {
  it('needs one target', () => {
    expect(parseCoachBuild({ ...request, sessions: 3 })).toBe('Pick a player or a squad.');
    expect(parseCoachBuild({ ...request, playerId: 'p1', squadId: 's1' })).toBe('Pick a player or a squad, not both.');
  });
  it('reads a player or a squad build', () => {
    expect(parseCoachBuild({ ...request, playerId: 'p1', experience: 'beginner', guidance: ' Work on  footwork ' })).toMatchObject({ target: { playerId: 'p1' }, experience: 'beginner', guidance: 'Work on footwork' });
    expect(parseCoachBuild({ ...request, squadId: 's1' })).toMatchObject({ target: { squadId: 's1' }, experience: 'improving' });
  });
  it('passes the experience and the coach note to the AI', () => {
    expect(guidanceLine('beginner', 'Footwork')).toBe('Player experience: beginner. Footwork');
  });
  it('applies a coach edit to titles and activities only', () => {
    const out = applyDayEdits(plan(), [{ day: 2, title: 'Footwork', activity: 'Short', }, { day: 1, activity: 'Shadow bat to a spinning ball for ten minutes, then check your head position.' }]);
    expect(out.days[1].title).toBe('Footwork');
    expect(out.days[1].activity).toContain('Throw the ball'); // too short to replace
    expect(out.days[0].activity).toContain('Shadow bat');
    expect(out.days[2]).toEqual(plan().days[2]);
  });
});

describe('sending a plan to a coach', () => {
  it('sends to a linked coach', async () => {
    links.add('coach:p1');
    const res = await submitForVerification('p1', 'plan-1', 'coach');
    expect(res).toMatchObject({ ok: true, coachName: 'Sam Coach' });
    expect(db.academy_plans[0]).toMatchObject({ verification_status: 'pending_review', requested_coach_id: 'coach' });
  });
  it('refuses a coach who is not linked', async () => {
    const res = await submitForVerification('p1', 'plan-1', 'coach');
    expect(res).toMatchObject({ ok: false, status: 403 });
    expect(db.academy_plans[0].verification_status).toBe('draft');
  });
  it('cannot send someone else\'s plan or send twice', async () => {
    links.add('coach:p1');
    expect(await submitForVerification('p2', 'plan-1', 'coach')).toMatchObject({ ok: false, status: 404 });
    await submitForVerification('p1', 'plan-1', 'coach');
    expect(await submitForVerification('p1', 'plan-1', 'coach')).toMatchObject({ ok: false, status: 409 });
  });
});

describe('a coach reviewing plans', () => {
  beforeEach(async () => {
    links.add('coach:p1');
    await submitForVerification('p1', 'plan-1', 'coach');
  });

  it('sees the plans addressed to them, from linked players', async () => {
    const res = await reviewQueue('coach');
    expect(res.ok && res.items.map((i) => i.id)).toEqual(['plan-1']);
    expect(res.ok && res.items[0].playerName).toBe('Ava Player');
  });
  it('does not see a plan once the player is no longer linked', async () => {
    links.clear();
    const res = await reviewQueue('coach');
    expect(res.ok && res.items).toEqual([]);
  });
  it('verifies with edits and a note', async () => {
    const res = await verifyPlan('coach', 'plan-1', { edits: [{ day: 1, title: 'Footwork first' }], note: 'Good plan, stay patient.' });
    expect(res).toEqual({ ok: true });
    expect(db.academy_plans[0]).toMatchObject({ verification_status: 'verified', verified_by: 'coach', coach_notes: 'Good plan, stay patient.' });
    expect(db.academy_plans[0].verified_at).toBeTruthy();
    expect((db.academy_plans[0].plan as Plan).days[0].title).toBe('Footwork first');
  });
  it('requests changes with a note, and the player can send it again', async () => {
    expect(await requestChanges('coach', 'plan-1', '')).toMatchObject({ ok: false, status: 400 });
    expect(await requestChanges('coach', 'plan-1', 'Add a warm up each day')).toEqual({ ok: true });
    expect(db.academy_plans[0]).toMatchObject({ verification_status: 'changes_requested', coach_notes: 'Add a warm up each day' });
    expect(await submitForVerification('p1', 'plan-1', 'coach')).toMatchObject({ ok: true });
    expect(db.academy_plans[0]).toMatchObject({ verification_status: 'pending_review', coach_notes: null });
  });
  it('rejects a coach the plan was not sent to', async () => {
    links.add('coach2:p1');
    expect(await verifyPlan('coach2', 'plan-1', {})).toMatchObject({ ok: false, status: 404 });
    expect(db.academy_plans[0].verification_status).toBe('pending_review');
  });
  it('rejects an unlinked coach from verifying or sending back', async () => {
    links.clear();
    expect(await verifyPlan('coach', 'plan-1', {})).toMatchObject({ ok: false, status: 403 });
    expect(await requestChanges('coach', 'plan-1', 'Change it')).toMatchObject({ ok: false, status: 403 });
    expect(db.academy_plans[0].verification_status).toBe('pending_review');
  });
  it('rejects someone who is not a coach', async () => {
    db.academy_plans[0].requested_coach_id = 'p2';
    links.add('p2:p1');
    expect(await verifyPlan('p2', 'plan-1', {})).toMatchObject({ ok: false, status: 403 });
  });
});

describe('a coach building a plan', () => {
  const player = { target: { playerId: 'p1' }, request, experience: 'improving' as const, guidance: 'Footwork' };

  it('refuses an unlinked player, for the preview and for approval', async () => {
    expect(await buildCoachPlan('coach', player)).toMatchObject({ ok: false, status: 403 });
    expect(await approveAndAssign('coach', { ...player, plan: plan() })).toMatchObject({ ok: false, status: 403 });
    expect(aiPlan).not.toHaveBeenCalled();
    expect(db.academy_assignments ?? []).toEqual([]);
  });
  it('builds a preview for a linked player from their marks and the coach guidance, and saves nothing', async () => {
    links.add('coach:p1');
    aiPlan.mockResolvedValue(plan());
    const res = await buildCoachPlan('coach', player);
    expect(res).toMatchObject({ ok: true, fromAi: true, players: 1 });
    expect(aiPlan).toHaveBeenCalledWith(request, expect.any(Set), expect.objectContaining({ lessonId: 'skills-grip-stance' }), 'Player experience: improving. Footwork');
    expect(db.academy_plans).toHaveLength(1);
  });
  it('falls back to a library plan when the AI is unavailable', async () => {
    links.add('coach:p1');
    aiPlan.mockResolvedValue(null);
    const res = await buildCoachPlan('coach', player);
    expect(res).toMatchObject({ ok: true, fromAi: false });
  });
  it('approves and assigns to one player as a verified coach plan', async () => {
    links.add('coach:p1');
    const res = await approveAndAssign('coach', { ...player, plan: plan(), coachNote: 'Go steady.' });
    expect(res).toEqual({ ok: true, count: 1 });
    const saved = db.academy_plans.find((r) => r.created_by === 'coach')!;
    expect(saved).toMatchObject({ user_id: 'p1', verification_status: 'verified', verified_by: 'coach', coach_notes: 'Go steady.' });
    expect(saved.verified_at).toBeTruthy();
    expect(db.academy_assignments).toEqual([expect.objectContaining({ coach_id: 'coach', player_id: 'p1', kind: 'plan', squad_id: null })]);
  });
  it('approves and assigns to every player in a squad', async () => {
    links.add('coach:p1'); links.add('coach:p2');
    db.academy_squads = [{ id: 's1', coach_id: 'coach', name: 'U15s' }];
    db.academy_squad_members = [{ squad_id: 's1', player_id: 'p1' }, { squad_id: 's1', player_id: 'p2' }];
    const res = await approveAndAssign('coach', { target: { squadId: 's1' }, request, experience: 'beginner', guidance: '', plan: plan() });
    expect(res).toEqual({ ok: true, count: 2 });
    expect(db.academy_plans.filter((r) => r.created_by === 'coach').map((r) => r.user_id).sort()).toEqual(['p1', 'p2']);
    expect(db.academy_assignments.map((r) => r.squad_id)).toEqual(['s1', 's1']);
  });
  it('refuses a whole squad if any member is not linked, and saves nothing', async () => {
    links.add('coach:p1');
    db.academy_squads = [{ id: 's1', coach_id: 'coach', name: 'U15s' }];
    db.academy_squad_members = [{ squad_id: 's1', player_id: 'p1' }, { squad_id: 's1', player_id: 'p2' }];
    expect(await approveAndAssign('coach', { target: { squadId: 's1' }, request, experience: 'beginner', guidance: '', plan: plan() })).toMatchObject({ ok: false, status: 403 });
    expect(db.academy_plans.filter((r) => r.created_by === 'coach')).toHaveLength(0);
  });
  it('refuses another coach\'s squad', async () => {
    db.academy_squads = [{ id: 's1', coach_id: 'coach2', name: 'Theirs' }];
    db.academy_squad_members = [{ squad_id: 's1', player_id: 'p1' }];
    links.add('coach:p1');
    expect(await buildCoachPlan('coach', { ...player, target: { squadId: 's1' } })).toMatchObject({ ok: false, status: 404 });
  });
  it('rejects an incomplete plan', async () => {
    links.add('coach:p1');
    const bad = plan(); bad.days[0].activity = 'Too short';
    expect(await approveAndAssign('coach', { ...player, plan: bad })).toMatchObject({ ok: false, status: 400 });
  });
  it('rejects a user who is not a coach', async () => {
    db.user_roles = [];
    links.add('coach:p1');
    expect(await buildCoachPlan('coach', player)).toMatchObject({ ok: false, status: 403 });
  });
});

describe('screens and routes', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const read = (p: string) => (jest.requireActual('fs') as typeof import('fs')).readFileSync(p, 'utf8');
  it('the coach route checks the linked-coach rules through the plan service, never directly', () => {
    const route = read('src/app/api/academy/coach/route.ts');
    for (const fn of ['buildCoachPlan', 'approveAndAssign', 'verifyPlan', 'requestChanges', 'reviewQueue']) expect(route).toContain(fn);
    expect(read('src/lib/academy/plan-verify.ts')).toContain("rpc('is_linked_coach'");
  });
  it('the plan page and Coach Desk show the builder and the queue, and the phone mirrors them', () => {
    expect(read('src/app/(dashboard)/academy/plan/page.tsx')).toMatch(/CoachPlanBuilder[\s\S]*PlansToVerify|PlansToVerify[\s\S]*CoachPlanBuilder/);
    expect(read('src/components/academy/CoachDesk.tsx')).toContain('CoachPlanBuilder');
    expect(read('expo/app/academy-coach.tsx')).toContain('CoachPlanBuilder');
    expect(read('expo/app/academy-plan.tsx')).toContain('PlanVerification');
    expect(read('src/components/academy/PlanVerification.tsx')).toContain('Get coach to verify');
    expect(read('expo/components/CoachPlanTools.tsx')).toContain('Approve & assign');
    expect(read('src/components/academy/CoachPlanTools.tsx')).toContain('Build AI coach plan');
  });
  it('the migration is idempotent and gates the coach read on is_linked_coach', () => {
    const sql = read('supabase/migrations/20261219000001_academy_plan_verification.sql');
    expect(sql).toContain('ADD COLUMN IF NOT EXISTS verification_status');
    expect(sql).toContain('DROP POLICY IF EXISTS');
    expect(sql).toContain('public.is_linked_coach((SELECT auth.uid()), user_id)');
    expect(sql).not.toMatch(/staging|setoryyizfqdfdpswpwl/i);
  });
});
