// Under-13 film consent, enforced on the server for every route that uploads, saves or shares a clip.
// One test per route: a player aged 12 with no active junior_film_consents row gets 403 consent_required and nothing
// is read or written past the gate. A second test lists every clip route so a new one without the check fails CI.
let age: number | null = 12;
let consented = false;
const touched: string[] = [];
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: async (req: { headers: Headers }) => ({ user: req.headers.get('x-test-user') ? { id: req.headers.get('x-test-user') } : null, supabase: { from: (t: string) => { touched.push(t); throw new Error(`route touched ${t} before the consent gate`); } } }) }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: (t: string) => {
  if (t !== 'junior_film_consents') { touched.push(t); throw new Error(`route touched ${t} before the consent gate`); }
  const q = { select: () => q, eq: () => q, is: () => q, limit: async () => ({ data: consented ? [{ id: 'c1' }] : [] }) };
  return q;
} }) }));
jest.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u12' } }, error: null }) }, from: (t: string) => { touched.push(t); throw new Error(`route touched ${t}`); } }) }));
jest.mock('@/lib/academy-v1/age', () => ({ getAgeInfo: async () => ({ age, band: null, source: 'profile' }) }));
jest.mock('@/lib/account/lock', () => ({ refuseIfLocked: async () => null }));
// Upload consent (the uploader's own tick boxes) is a separate check; let it pass so the film gate is what is tested.
jest.mock('@/lib/safeguarding/upload-consent-server', () => ({ requireUploadConsent: async () => null }));
jest.mock('@/lib/action-change/flag', () => ({ actionChangeEnabled: () => true }));

import fs from 'fs';
import path from 'path';
import { NextRequest } from 'next/server';
import * as saveResult from '@/app/api/analysis/save-result/route';
import * as coachingRead from '@/app/api/analysis/coaching-read/route';
import * as actionBaseline from '@/app/api/analysis/action-baseline/route';
import * as actionChange from '@/app/api/analysis/action-change/route';
import * as highlights from '@/app/api/highlights/route';
import * as netSessions from '@/app/api/net-lab/sessions/route';
import * as netBalls from '@/app/api/net-lab/sessions/[id]/balls/route';
import * as netAnalyse from '@/app/api/net-lab/balls/[id]/analyse/route';
import * as netPose from '@/app/api/net-lab/replay/[ballId]/pose/route';
import * as stills from '@/app/api/analysis/stills/route';

const call = (url: string, method = 'POST') => new NextRequest(`http://localhost${url}`, { method, headers: { 'x-test-user': 'u12', 'content-type': 'application/json' }, body: JSON.stringify({ analysis_type: 'throw', result_json: { a: 1 }, contentType: 'video/mp4', clips: [], mode: 'batting' }) });
const params = { params: Promise.resolve({ id: '11111111-1111-1111-1111-111111111111' }) };
const ballParams = { params: Promise.resolve({ ballId: '11111111-1111-1111-1111-111111111111' }) };

const ROUTES: Array<[string, (req: NextRequest) => Promise<Response>, string]> = [
  ['Analysis save-result', (r) => saveResult.POST(r), '/api/analysis/save-result'],
  ['Analysis coaching-read', (r) => coachingRead.POST(r), '/api/analysis/coaching-read'],
  ['Analysis action baseline', (r) => actionBaseline.POST(r), '/api/analysis/action-baseline'],
  ['Analysis action change', (r) => actionChange.POST(r), '/api/analysis/action-change'],
  ['Highlights (clips saved and signed for sharing)', (r) => highlights.POST(r), '/api/highlights'],
  ['Net Lab new session', (r) => netSessions.POST(r), '/api/net-lab/sessions'],
  ['Net Lab signed upload URL for a ball', (r) => netBalls.POST(r, params), '/api/net-lab/sessions/x/balls'],
  ['Net Lab analyse an uploaded ball', (r) => netAnalyse.POST(r, params), '/api/net-lab/balls/x/analyse'],
  ['Net Lab read the body of an uploaded ball', (r) => netPose.POST(r, ballParams), '/api/net-lab/replay/x/pose'],
  ['Analysis phase stills', (r) => stills.POST(r), '/api/analysis/stills'],
];

beforeAll(() => { jest.spyOn(console, 'error').mockImplementation(() => undefined); });
beforeEach(() => { age = 12; consented = false; touched.length = 0; });

describe('under 13 without guardian consent', () => {
  it.each(ROUTES)('%s refuses with 403 consent_required and touches nothing', async (_name, run, url) => {
    const res = await run(call(url));
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.code).toBe('consent_required');
    expect(body.consent_required).toBe(true);
    expect(touched).toEqual([]);
  });

  it.each(ROUTES)('%s lets the gate through once a guardian has consented', async (_name, run, url) => {
    consented = true;
    let status = 0;
    try { status = (await run(call(url))).status; } catch { status = -1; }
    // Past the gate the mocked database throws or the route answers on its own terms; it must not be the consent refusal.
    expect(touched.length > 0 || status !== 403).toBe(true);
  });

  it.each(ROUTES)('%s does not ask a player aged 13 or over for it', async (_name, run, url) => {
    age = 13;
    let body: { code?: string } | null = null;
    try { body = await (await run(call(url))).json(); } catch { body = null; }
    expect(body?.code).not.toBe('consent_required');
  });
});

// Every route that handles a clip must carry the check. A new one that is not on a list fails here.
const API = path.join(__dirname, '../app/api');
const routeFiles = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? routeFiles(path.join(dir, e.name)) : e.name === 'route.ts' ? [path.join(dir, e.name)] : []));
const rel = (f: string) => path.relative(API, f).split(path.sep).join('/');
const HANDLES_CLIPS = /requireUploadConsent|\.storage\b|createSignedUploadUrl|createSignedUrl|net-lab\/service|lib\/highlights|parsePoseClip|pose_frames|video\/(mp4|webm)/;

const GATED = ['analysis/save-result/route.ts', 'analysis/coaching-read/route.ts', 'analysis/action-baseline/route.ts', 'analysis/action-change/route.ts',
  'highlights/route.ts', 'net-lab/sessions/route.ts', 'net-lab/sessions/[id]/balls/route.ts', 'net-lab/balls/[id]/analyse/route.ts', 'net-lab/replay/[ballId]/pose/route.ts',
  'analysis/stills/route.ts'];
// Reads or deletes the player's own clips and uploads or shares nothing.
const EXEMPT: Record<string, string> = {
  'net-lab/balls/[id]/route.ts': 'rename or delete the player\'s own ball',
  'net-lab/sessions/[id]/route.ts': 'read or delete the player\'s own session',
  'balls/[ballId]/notes/route.ts': 'a coach uploads a short voice note (audio only, no film); the player sends nothing, and the storage policy needs a linked coach (DBS for under-18s)',
};

describe('every clip route carries the film consent check', () => {
  const files = routeFiles(API).filter((f) => HANDLES_CLIPS.test(fs.readFileSync(f, 'utf8')));
  it('lists every route that handles a clip as gated or exempt', () => {
    const unlisted = files.map(rel).filter((r) => !GATED.includes(r) && !(r in EXEMPT));
    expect(unlisted).toEqual([]);
  });
  it.each(GATED)('%s calls refuseIfFilmConsentMissing before any other work', (r) => {
    const src = fs.readFileSync(path.join(API, r), 'utf8');
    expect(src).toContain('await refuseIfFilmConsentMissing(user.id)');
    // before the upload consent check, so a junior gets consent_required rather than a different refusal
    if (src.includes('requireUploadConsent(req')) expect(src.indexOf('refuseIfFilmConsentMissing(user.id)')).toBeLessThan(src.indexOf('requireUploadConsent(req'));
  });
  it('has no stale entries', () => {
    for (const r of [...GATED, ...Object.keys(EXEMPT)]) expect(fs.existsSync(path.join(API, r))).toBe(true);
  });
});

// Browser and phone code that sends a file straight to storage. Each is covered by a gated route that issues the
// upload, or by the restrictive storage policy in the migration (film_consent_ok), which the Postgres test exercises.
describe('direct storage uploads from clients', () => {
  const walk = (dir: string): string[] => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.name === 'node_modules' || e.name === '__tests__' ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [path.join(dir, e.name)] : []) : [];
  const root = path.join(__dirname, '../..');
  const found = [...walk(path.join(root, 'src')), ...walk(path.join(root, 'expo'))]
    .filter((f) => /\.storage\.from\([^)]*\)\s*\.(upload|uploadToSignedUrl)\(/.test(fs.readFileSync(f, 'utf8')))
    .map((f) => path.relative(root, f).split(path.sep).join('/')).sort();
  it('lists every client that uploads a file', () => {
    // src/lib/net-lab/replay/pose-job.ts is not a client: the server (service role) writes a ball's body keypoints (a small JSON file, not film) into the private
    // net-lab-pose bucket, which has no storage policy at all, so a player or a phone can never write there. It is reached only from routes that passed netLabGate.
    // src/app/api/balls/[ballId]/notes/route.ts: a linked coach's voice note in the private coach-ball-notes bucket (audio, not a player's film), gated by coach_may_note_ball.
    expect(found).toEqual(['expo/lib/net-lab.ts', 'src/app/api/analysis/stills/route.ts', 'src/app/api/balls/[ballId]/notes/route.ts', 'src/components/analyse/AnalyseClient.tsx', 'src/components/analyse/NetLabClient.tsx', 'src/lib/net-lab/replay/pose-job.ts']);
  });
  it('the highlights upload checks consent first, and the storage policy backs it', () => {
    expect(fs.readFileSync(path.join(root, 'src/components/analyse/AnalyseClient.tsx'), 'utf8')).toContain('/api/academy/v1/consent');
    expect(fs.readFileSync(path.join(root, 'supabase/migrations/20261216000001_academy_wellness_v1.sql'), 'utf8')).toContain('film_consent_ok');
  });
});
