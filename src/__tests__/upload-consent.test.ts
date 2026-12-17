// The pre-upload safeguarding consent: the boxes each role must tick, the gate that shows them, the server
// route that records them, and the upload endpoints that refuse a request without a valid recent consent.
import { readFileSync } from 'fs';
import { join } from 'path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextRequest } from 'next/server';

type Row = Record<string, unknown>;
const tables: Record<string, Row[]> = {};
let seq = 0;

function chain(table: string) {
  const filters: Array<(row: Row) => boolean> = [];
  let op: 'select' | 'insert' | null = null;
  let payload: Row | null = null;
  let single = false;
  const c: Record<string, unknown> = {};
  c.select = () => { if (!op) op = 'select'; return c; };
  c.eq = (k: string, v: unknown) => { filters.push((r) => r[k] === v); return c; };
  c.gte = (k: string, v: unknown) => { filters.push((r) => String(r[k] ?? '') >= String(v)); return c; };
  for (const m of ['order', 'limit']) c[m] = () => c;
  c.maybeSingle = () => { single = true; return c; };
  c.single = () => { single = true; return c; };
  c.insert = (row: Row) => { op = 'insert'; payload = row; return c; };
  c.then = (res: (v: unknown) => unknown) => {
    if (op === 'insert') {
      const row = { id: `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`, created_at: new Date().toISOString(), ...payload };
      tables[table] = [...(tables[table] ?? []), row];
      res({ data: row, error: null });
      return;
    }
    const rows = (tables[table] ?? []).filter((r) => filters.every((f) => f(r)));
    res({ data: single ? rows[0] ?? null : rows, error: null });
  };
  return c;
}

let audience = { roles: ['parent'] as string[], junior: false, admin: false };
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: (t: string) => chain(t) }) }));
jest.mock('@/lib/supabase/request-auth', () => ({
  getRequestAuth: async (req: { headers: Headers }) => {
    const id = req.headers.get('x-test-user');
    return { user: id ? { id } : null, supabase: { from: () => chain('none') } };
  },
}));
jest.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: '11111111-1111-4111-8111-111111111111' } }, error: null }) } }) }));
jest.mock('@/lib/account/lock', () => ({ refuseIfLocked: async () => null }));
jest.mock('@/lib/nav/audience', () => ({ getAudience: async () => audience }));
jest.mock('@/lib/nav/role-pages', () => ({ holdsRole: (a: { roles: string[] }, r: string) => a.roles.includes(r) }));

import {
  CONSENT_BOXES, CONSENT_HEADER, UPLOADER_ROLES, acceptedMap, isConsentId, missingBoxes,
} from '@/lib/safeguarding/upload-consent';
import * as expoLib from '../../expo/lib/uploadConsent';
import * as webLib from '@/lib/safeguarding/upload-consent';
import { currentConsent, requireUploadConsent } from '@/lib/safeguarding/upload-consent-server';
import { ConsentForm, canContinue } from '@/components/safeguarding/UploadConsentGate';
import { POST as consentPost } from '@/app/api/upload-consent/route';
import { POST as highlightsPost } from '@/app/api/highlights/route';
import { POST as netLabSessionPost } from '@/app/api/net-lab/sessions/route';
import { POST as netLabBallPost } from '@/app/api/net-lab/sessions/[id]/balls/route';
import { POST as netLabAnalysePost } from '@/app/api/net-lab/balls/[id]/analyse/route';
import { POST as coachingReadPost } from '@/app/api/analysis/coaching-read/route';
import { POST as saveResultPost } from '@/app/api/analysis/save-result/route';

const USER = '11111111-1111-4111-8111-111111111111';
const req = (url: string, body: unknown, headers: Record<string, string> = { 'x-test-user': USER }) =>
  new NextRequest(`http://localhost${url}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

beforeEach(() => {
  for (const k of Object.keys(tables)) delete tables[k];
  audience = { roles: ['parent'], junior: false, admin: false };
});

describe('role boxes', () => {
  it('asks the numbers the spec sets for each role', () => {
    expect(CONSENT_BOXES.parent).toHaveLength(4);
    expect(CONSENT_BOXES.coach).toHaveLength(5);
    expect(CONSENT_BOXES.club_admin).toHaveLength(5);
    expect(CONSENT_BOXES.player).toHaveLength(3);
  });
  it('only a literal true counts as ticked', () => {
    const all = acceptedMap('player');
    expect(missingBoxes('player', all)).toEqual([]);
    for (const bad of ['true', 1, null, undefined, 'yes', {}]) {
      expect(missingBoxes('player', { ...all, policies: bad })).toEqual(['policies']);
    }
    expect(missingBoxes('player', null)).toHaveLength(3);
    expect(missingBoxes('player', [])).toHaveLength(3);
  });
  it('keeps no emoji, em-dash or visible 18+ in the copy', () => {
    for (const role of UPLOADER_ROLES) for (const b of CONSENT_BOXES[role]) {
      expect(b.label).not.toMatch(/—|18\+|\p{Extended_Pictographic}/u);
    }
  });
  it('is the same in the app as on the web', () => {
    expect(expoLib.CONSENT_BOXES).toEqual(CONSENT_BOXES);
    expect(expoLib.CONSENT_VERSION).toBe('v1');
    expect(expoLib.CONSENT_HEADER).toBe(CONSENT_HEADER);
    expect(expoLib.ROLE_LABELS).toEqual({ parent: 'Parent or guardian', coach: 'Coach', club_admin: 'Club official', player: 'Adult player' });
  });
  it('has no expiry in the web or the app: a consent lasts until CONSENT_VERSION changes', () => {
    expect('CONSENT_TTL_MS' in webLib).toBe(false);
    expect('isFresh' in webLib).toBe(false);
    expect('CONSENT_TTL_MS' in expoLib).toBe(false);
    expect('isFresh' in expoLib).toBe(false);
    expect(isConsentId('not-a-uuid')).toBe(false);
  });
});

describe('the gate (a)', () => {
  it('starts with nothing ticked and the upload button disabled, for every role', () => {
    for (const role of UPLOADER_ROLES) {
      const html = renderToStaticMarkup(createElement(ConsentForm, { role, busy: false, error: null, onSubmit: () => undefined }));
      expect((html.match(/type="checkbox"/g) ?? []).length + (html.match(/role="checkbox"/g) ?? []).length).toBe(CONSENT_BOXES[role].length);
      expect(html).not.toMatch(/checked=""/);
      expect(html).not.toMatch(/aria-checked="true"/);
      expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Continue to upload|Continue to upload<\/button>/);
      expect(/<button[^>]*disabled/.test(html.slice(html.lastIndexOf('<button')))).toBe(true);
      expect(html.toLowerCase()).not.toContain('select all');
    }
  });
  it('enables continuing only when every box of the role is ticked', () => {
    for (const role of UPLOADER_ROLES) {
      const keys = CONSENT_BOXES[role].map((b) => b.key);
      expect(canContinue(role, {})).toBe(false);
      for (const skipped of keys) {
        const ticked = Object.fromEntries(keys.filter((k) => k !== skipped).map((k) => [k, true]));
        expect(canContinue(role, ticked)).toBe(false);
      }
      expect(canContinue(role, Object.fromEntries(keys.map((k) => [k, true])))).toBe(true);
    }
  });
  it('links to the safeguarding and privacy policies', () => {
    const html = renderToStaticMarkup(createElement(ConsentForm, { role: 'parent', busy: false, error: null, onSubmit: () => undefined }));
    expect(html).toContain('href="/safeguarding"');
    expect(html).toContain('href="/privacy"');
  });
});

describe('POST /api/upload-consent (b)', () => {
  const full = (role: 'parent' | 'coach' | 'player') => acceptedMap(role);
  it('records a complete consent and returns its id', async () => {
    const res = await consentPost(req('/api/upload-consent', { role: 'parent', surface: 'analyse', checkboxes: full('parent') }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(isConsentId(json.consentId)).toBe(true);
    expect(tables.upload_consents).toHaveLength(1);
    expect(tables.upload_consents[0]).toMatchObject({ user_id: USER, uploader_role: 'parent', upload_surface: 'analyse', consent_version: 'v1' });
  });
  it('answers 400 when a box is missing, false or not a boolean, and records nothing', async () => {
    const cases: unknown[] = [
      {},
      null,
      { ...full('parent'), policies: false },
      { ...full('parent'), own_child_only: 'true' },
      Object.fromEntries(Object.entries(full('parent')).slice(1)),
    ];
    for (const checkboxes of cases) {
      const res = await consentPost(req('/api/upload-consent', { role: 'parent', surface: 'analyse', checkboxes }));
      expect(res.status).toBe(400);
    }
    expect(tables.upload_consents ?? []).toHaveLength(0);
  });
  it('answers 400 for an unknown role or surface, 401 when signed out, 403 for a role not held or a junior', async () => {
    expect((await consentPost(req('/api/upload-consent', { role: 'admin', surface: 'analyse', checkboxes: full('parent') }))).status).toBe(400);
    expect((await consentPost(req('/api/upload-consent', { role: 'parent', surface: 'nowhere', checkboxes: full('parent') }))).status).toBe(400);
    expect((await consentPost(req('/api/upload-consent', { role: 'parent', surface: 'analyse', checkboxes: full('parent') }, {}))).status).toBe(401);
    expect((await consentPost(req('/api/upload-consent', { role: 'coach', surface: 'analyse', checkboxes: full('coach') }))).status).toBe(403);
    audience = { roles: [], junior: true, admin: false };
    expect((await consentPost(req('/api/upload-consent', { role: 'parent', surface: 'analyse', checkboxes: full('parent') }))).status).toBe(403);
    expect(tables.upload_consents ?? []).toHaveLength(0);
  });
});

describe('requireUploadConsent', () => {
  const put = (over: Row = {}) => {
    const row = { id: '22222222-2222-4222-8222-222222222222', user_id: USER, uploader_role: 'parent', upload_surface: 'analyse', consent_version: 'v1', checkboxes_accepted: acceptedMap('parent'), created_at: new Date().toISOString(), ...over };
    tables.upload_consents = [row];
    return row.id as string;
  };
  const withId = (id: string | null) => new Request('http://localhost/x', { method: 'POST', headers: id ? { [CONSENT_HEADER]: id } : {} });

  it('lets a valid consent for this user through', async () => {
    expect(await requireUploadConsent(withId(put()), USER)).toBeNull();
  });
  it('one consent covers every upload surface, however it was recorded', async () => {
    for (const surface of ['analyse', 'netlab', 'balltrack', 'community', 'highlights']) {
      expect(await requireUploadConsent(withId(put({ upload_surface: surface })), USER)).toBeNull();
    }
  });
  it('never expires: a consent recorded long ago is still good for the current version', async () => {
    const old = put({ created_at: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString() });
    expect(await requireUploadConsent(withId(old), USER)).toBeNull();
  });
  it('refuses no header, a bad id, an unknown id, another user, or an incomplete consent', async () => {
    const id = put();
    const refusals: Array<[Request, string]> = [
      [withId(null), USER],
      [withId('nope'), USER],
      [withId('33333333-3333-4333-8333-333333333333'), USER],
      [withId(id), '99999999-9999-4999-8999-999999999999'],
    ];
    for (const [r, u] of refusals) {
      const res = await requireUploadConsent(r, u);
      expect(res?.status).toBe(403);
      expect((await res!.json()).code).toBe('upload_consent_required');
    }
    const partial = put({ checkboxes_accepted: { ...acceptedMap('parent'), policies: false } });
    expect((await requireUploadConsent(withId(partial), USER))?.status).toBe(403);
  });
  it('bumping CONSENT_VERSION asks again: a consent for another version is refused', async () => {
    const oldVersion = put({ consent_version: 'v0' });
    expect((await requireUploadConsent(withId(oldVersion), USER))?.status).toBe(403);
  });
  it('refuses a junior, or a role they do not hold, even when a consent row exists', async () => {
    const id = put();
    audience = { roles: [], junior: true, admin: false };
    expect((await requireUploadConsent(withId(id), USER))?.status).toBe(403);
    audience = { roles: ['player'], junior: false, admin: false };
    expect((await requireUploadConsent(withId(id), USER))?.status).toBe(403);
  });
});

describe('currentConsent: once per account', () => {
  it('finds the account consent from any surface, and nothing for a different version or incomplete boxes', async () => {
    tables.upload_consents = [{ id: '55555555-5555-4555-8555-555555555555', user_id: USER, uploader_role: 'parent', upload_surface: 'netlab', consent_version: 'v1', checkboxes_accepted: acceptedMap('parent'), created_at: '2026-01-01T00:00:00Z' }];
    expect((await currentConsent(USER))?.consentId).toBe('55555555-5555-4555-8555-555555555555');
    tables.upload_consents = [{ id: '55555555-5555-4555-8555-555555555555', user_id: USER, uploader_role: 'parent', upload_surface: 'netlab', consent_version: 'v0', checkboxes_accepted: acceptedMap('parent'), created_at: '2026-01-01T00:00:00Z' }];
    expect(await currentConsent(USER)).toBeNull();
    tables.upload_consents = [{ id: '55555555-5555-4555-8555-555555555555', user_id: USER, uploader_role: 'parent', upload_surface: 'netlab', consent_version: 'v1', checkboxes_accepted: { ...acceptedMap('parent'), policies: false }, created_at: '2026-01-01T00:00:00Z' }];
    expect(await currentConsent(USER)).toBeNull();
  });
  it('the gate and the phone sheet both check the server quietly on mount', () => {
    const web = readFileSync(join(__dirname, '../components/safeguarding/UploadConsentGate.tsx'), 'utf8');
    const app = readFileSync(join(__dirname, '../../expo/components/net-lab/UploadConsentSheet.tsx'), 'utf8');
    for (const src of [web, app]) {
      expect(src).toMatch(/useEffect\(\(\) => \{\s*let alive = true;\s*(fetch|api)/);
      expect(src).toContain('NO_EXPIRY');
    }
  });
});

describe('upload and analysis endpoints (c)', () => {
  const ctx = { params: Promise.resolve({ id: 'abc' }) };
  const endpoints: Array<[string, () => Promise<Response>]> = [
    ['highlights', () => highlightsPost(req('/api/highlights', { mode: 'bowling', clips: [] }))],
    ['net-lab sessions', () => netLabSessionPost(req('/api/net-lab/sessions', { overs: '1', handedness: 'RHB', cameraEnd: 'bowler' }))],
    ['net-lab balls', () => netLabBallPost(req('/api/net-lab/sessions/abc/balls', { contentType: 'video/mp4' }), ctx)],
    ['net-lab analyse', () => netLabAnalysePost(req('/api/net-lab/balls/abc/analyse', {}), ctx)],
    ['coaching-read', () => coachingReadPost(req('/api/analysis/coaching-read', {}))],
    ['save-result', () => saveResultPost(req('/api/analysis/save-result', {}))],
  ];
  it.each(endpoints)('%s refuses a request with no consent id', async (_name, call) => {
    const res = await call();
    expect(res.status).toBe(403);
    expect((await res.json()).code).toBe('upload_consent_required');
  });
  it.each(endpoints)('%s refuses another person’s consent id', async (_name, call) => {
    tables.upload_consents = [{ id: '44444444-4444-4444-8444-444444444444', user_id: 'someone-else', uploader_role: 'parent', upload_surface: 'analyse', consent_version: 'v1', checkboxes_accepted: acceptedMap('parent'), created_at: new Date().toISOString() }];
    const res = await call();
    expect(res.status).toBe(403);
  });
});

describe('migration', () => {
  const sql = readFileSync(join(__dirname, '../../supabase/migrations/20261214000001_upload_consents.sql'), 'utf8');
  const lockdown = readFileSync(join(__dirname, '../../supabase/migrations/20261214000002_upload_consents_server_only.sql'), 'utf8');
  it('turns on row level security and lets the owner and an admin read', () => {
    expect(sql).toMatch(/enable row level security/i);
    expect(sql).toMatch(/create policy upload_consents_own_read[\s\S]*auth\.uid\(\) = user_id/i);
    expect(sql).toMatch(/create policy upload_consents_admin_read[\s\S]*is_shiftup_admin\(\)/i);
    expect(sql).toMatch(/revoke update, delete on upload_consents from authenticated, anon/i);
  });
  it('takes away the browser insert, so only the server can record a consent', () => {
    expect(lockdown).toMatch(/drop policy if exists upload_consents_own_insert/i);
    expect(lockdown).toMatch(/revoke insert, update, delete on public\.upload_consents from public, anon, authenticated/i);
    expect(lockdown).not.toMatch(/create policy/i);
  });
});
