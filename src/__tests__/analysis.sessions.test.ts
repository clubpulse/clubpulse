import fs from 'fs';
import path from 'path';
import { asAnalysisRows, summariseProgress, type AnalysisRow } from '@/lib/analysis/reports';
import { ballOf, composeReport, deltaVsPrevious, fallbackReport, parseReportAi, parseSessionParam, sessionReportPrompt, sessionStats, weakestOf } from '@/lib/analysis/session';
import { missingSchema } from '@/lib/analysis/session-server';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');
const metrics = (a: number, b: number) => [{ key: 'a', label: 'Front elbow', score: a }, { key: 'b', label: 'Head stability', score: b }];
const row = (id: string, at: string, overall: number, m = metrics(60, 80), extra: Partial<AnalysisRow> = {}): AnalysisRow => ({
  id, created_at: at, analysis_type: 'pose', result_json: { overall, mode: 'batting', metrics: m }, coaching_paragraph: null, ...extra,
});

describe('session numbers', () => {
  const balls = [ballOf(row('1', '2026-01-01T10:00:00Z', 60)), ballOf(row('2', '2026-01-01T10:01:00Z', 80, metrics(90, 70))), ballOf(row('3', '2026-01-01T10:02:00Z', 70))];
  it('works out average, best, weakest and the most common fix', () => {
    expect(sessionStats(balls)).toEqual({ ballCount: 3, avgMark: 70, bestMark: 80, weakestMark: 60, mostCommonFix: 'Front elbow' });
  });
  it('finds a ball\'s weakest measure, ignoring excused ones', () => {
    expect(weakestOf({ metrics: [{ label: 'X', score: 10, excused: true }, { label: 'Y', score: 40 }] })).toBe('Y');
    expect(weakestOf(null)).toBeNull();
  });
  it('compares with the last session', () => {
    expect(deltaVsPrevious(70, 64)).toBe(6);
    expect(deltaVsPrevious(70, null)).toBeNull();
  });
  it('writes a plain fallback report that always fits', () => {
    const r = fallbackReport(sessionStats(balls), balls, 6);
    expect(r.ballBreakdown).toHaveLength(3);
    expect(r.deltaVsPrevious).toBe(6);
    expect(r.mainFix).toContain('front elbow');
  });
  it('accepts a short Coach AI report and rejects a long or decimal one', () => {
    const ok = { headline: 'A steady session.', wentWell: 'Your head stayed still on most balls.', mainFix: 'Lead with the front elbow.', nextSessionDrill: 'Twelve slow shadow swings before you start.' };
    expect(parseReportAi(JSON.stringify(ok))).toEqual(ok);
    expect(parseReportAi({ ...ok, mainFix: 'Elbow at 0.51 is low.' })).toBeNull();
    expect(composeReport(sessionStats(balls), balls, null, parseReportAi(ok)).headline).toBe('A steady session.');
    expect(composeReport(sessionStats(balls), balls, null, null).headline).toBe('3 balls in the book.');
    expect(sessionReportPrompt(sessionStats(balls), balls, 6, 'batting')).toContain('ONLY a JSON object');
  });
  it('reads session addresses', () => {
    const id = '5a1f3c1e-0000-4000-8000-000000000001';
    expect(parseSessionParam(id)).toEqual({ kind: 'session', id });
    expect(parseSessionParam(`r-${id}`)).toEqual({ kind: 'ball', id });
    expect(parseSessionParam('nope')).toBeNull();
    expect(parseSessionParam("r-1'; drop table")).toBeNull();
  });
  it('treats a missing migration as such', () => {
    expect(missingSchema({ code: '42703' })).toBe(true);
    expect(missingSchema({ code: 'PGRST205', message: 'Could not find the table technique_sessions' })).toBe(true);
    expect(missingSchema({ code: '23505' })).toBe(false);
    expect(missingSchema(null)).toBe(false);
  });
});

describe('My Progress sessions', () => {
  const sid = '5a1f3c1e-0000-4000-8000-000000000001';
  const rows = [
    row('a', '2026-01-01T10:00:00Z', 60, undefined, { session_id: sid }),
    row('b', '2026-01-01T10:01:00Z', 80, undefined, { session_id: sid }),
    row('c', '2026-01-03T10:00:00Z', 50),
  ];
  it('groups balls by session and lists older rows as one-ball sessions, newest first', () => {
    const r = summariseProgress(rows);
    expect(r.sessions.map((s) => [s.param, s.ballCount, s.avgMark])).toEqual([['r-c', 1, 50], [sid, 2, 70]]);
    expect(r.count).toBe(2);
  });
  it('uses the saved session report for the two-line summary', () => {
    const info = new Map([[sid, { started_at: '2026-01-01T09:59:00Z', report_json: { wentWell: 'Your head stayed still.', mainFix: 'Lead with the front elbow.' } }]]);
    expect(summariseProgress(rows, info).sessions[1].note).toBe('Your head stayed still.\nLead with the front elbow.');
  });
  it('charts the latest 20 marks and gives the change since the first', () => {
    const many = Array.from({ length: 30 }, (_, i) => row(`r${i}`, `2026-02-${String(i + 1).padStart(2, '0')}T10:00:00Z`, 40 + i));
    const r = summariseProgress(many);
    expect(r.marks).toHaveLength(20);
    expect(r.marks[19]).toBe(69);
    expect(r.markDelta).toBe(29);
  });
  it('reads session_id from rows', () => {
    expect(asAnalysisRows([{ id: 'x', created_at: '2026-01-01T00:00:00Z', analysis_type: 'pose', result_json: {}, coaching_paragraph: null, session_id: sid }])[0].session_id).toBe(sid);
  });
});

describe('wiring', () => {
  it('the migration is additive, idempotent, own-row RLS, and adds session_id with an index', () => {
    const sql = read('supabase/migrations/20261217000004_technique_sessions.sql');
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS public\.technique_sessions/);
    for (const col of ['report_json jsonb', 'ball_count  integer', 'avg_mark', 'best_mark', 'ended_at']) expect(sql).toContain(col);
    expect(sql).toMatch(/ENABLE ROW LEVEL SECURITY/);
    expect((sql.match(/auth\.uid\(\) = user_id/g) ?? []).length).toBeGreaterThanOrEqual(5);
    expect(sql).toMatch(/ADD COLUMN IF NOT EXISTS session_id uuid REFERENCES public\.technique_sessions\(id\) ON DELETE SET NULL/);
    expect(sql).toMatch(/analysis_results_user_session_idx[\s\S]*\(user_id, session_id\)/);
    expect(sql).not.toMatch(/DROP\s+(TABLE|COLUMN)/i);
  });
  it('save-result only links a ball to the caller\'s own session and falls back without the column', () => {
    const src = read('src/app/api/analysis/save-result/route.ts');
    expect(src).toMatch(/technique_sessions[\s\S]*\.eq\('user_id', user\.id\)/);
    expect(src).toContain('missingSchema');
  });
  it('the session routes exist and finish computes and saves the report', () => {
    expect(read('src/app/api/analysis/sessions/route.ts')).toMatch(/export async function POST[\s\S]*export async function GET/);
    expect(read('src/app/api/analysis/sessions/[id]/route.ts')).toContain('export async function GET');
    const fin = read('src/app/api/analysis/sessions/[id]/finish/route.ts');
    expect(fin).toMatch(/ended_at/);
    for (const k of ['ball_count', 'avg_mark', 'best_mark', 'report_json']) expect(fin).toContain(k);
  });
  it('/analyse starts a session on the first clip, saves every ball, and ends into the report', () => {
    const c = read('src/components/analyse/AnalyseClient.tsx');
    expect(c).toContain("fetch('/api/analysis/sessions'");
    expect(c).toContain('saveOtherBalls(entries, first)');
    expect(c).toMatch(/\/api\/analysis\/sessions\/\$\{id\}\/finish/);
    expect(c).toContain('/sessions/${id}');
    expect(read('src/components/analyse/SessionBar.tsx')).toMatch(/Session · \{balls\}[\s\S]*Add ball \/ video[\s\S]*End session/);
  });
  it('the report page is protected and opens in the phone', () => {
    expect(read('src/proxy.ts')).toContain('"/sessions"');
    expect(read('src/lib/auth/app-view.ts')).toMatch(/APP_PATHS = \[[\s\S]*'\/sessions'/);
    expect(read('expo/app/web.tsx')).toContain("'/sessions'");
    const view = read('src/components/sessions/SessionReportView.tsx');
    for (const t of ['Session mark', 'Ball by ball', 'What worked', 'Main focus', 'Next session drill']) expect(view).toContain(t);
  });
  it('My Progress mirrors on web and phone with no glyph emoji and a clipped chart', () => {
    const web = read('src/app/(dashboard)/coaching-history/page.tsx');
    const app = read('expo/app/my-progress.tsx');
    for (const src of [web, app]) {
      expect(src).not.toMatch(/cricket-bat-and-ball|direct-hit|Glyph/);
      expect(src).toContain('since the first');
      expect(src).toMatch(/overflow: ?'hidden'/);
      expect(src).toContain('Latest ');
    }
    expect(web).toContain('/sessions/${s.param}');
    expect(app).toContain('/sessions/${s.param}');
    expect(app).toContain("'activity'");
  });
});
