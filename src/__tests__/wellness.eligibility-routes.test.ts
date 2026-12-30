// RC1-C: direct API and action access by subject. The subject lookup is mocked; the gate and routes are real.
const mockSubject = jest.fn();
jest.mock('@/lib/wellness/eligibility-server', () => {
  const actual = jest.requireActual('@/lib/wellness/eligibility') as typeof import('@/lib/wellness/eligibility');
  const { NextResponse } = jest.requireActual('next/server') as typeof import('next/server');
  const access = async (id: string, f: import('@/lib/wellness/eligibility').WellnessFeature) => actual.wellnessDecision(f, await mockSubject(id));
  return {
    wellnessAccessFor: access,
    refuseIfWellnessDenied: async (id: string, f: never) => { const d = await access(id, f); return d.allowed ? null : NextResponse.json({ error: d.message, reason: d.reason, wellness: true }, { status: 403 }); },
    wellnessDeniedAction: async (id: string, f: never) => { const d = await access(id, f); return d.allowed ? null : { success: false, error: d.message }; },
  };
});
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: async (req: { headers: Headers }) => ({ user: req.headers.get('x-test-user') ? { id: req.headers.get('x-test-user') } : null }) }));
jest.mock('@/lib/account/lock', () => ({ refuseIfLocked: async () => null, lockedAction: async () => null, isLocked: async () => false }));
jest.mock('@/lib/wellness/service', () => ({
  readinessToday: jest.fn(async () => ({ success: true, data: { date: '2026-12-29', readiness: null } })),
  readinessTrendFor: jest.fn(async () => ({ success: true, data: { days: [], rows: [] } })),
  saveReadinessFor: jest.fn(async () => ({ success: true, data: null })),
  recoveryLogFor: jest.fn(async () => ({ success: true, data: [] })),
  saveRecoveryFor: jest.fn(async () => ({ success: true, data: null })),
  deleteRecoveryFor: jest.fn(async () => ({ success: true, data: null })),
}));

import { NextRequest } from 'next/server';
import * as readiness from '@/app/api/wellness/readiness/route';
import * as recovery from '@/app/api/wellness/recovery/route';
import * as svc from '@/lib/wellness/service';

const req = (path: string, method = 'GET', user?: string, body?: unknown) =>
  new NextRequest(`http://localhost${path}`, { method, headers: user ? { 'x-test-user': user } : {}, body: body === undefined ? undefined : JSON.stringify(body) });

const subjects: Record<string, unknown> = {
  adult: { junior: false, age: null, consent: 'granted' },
  teen: { junior: true, age: 15, consent: 'granted' },
  child: { junior: true, age: 10, consent: 'granted' },
  noconsent: { junior: true, age: 15, consent: 'missing' },
  revoked: { junior: true, age: 15, consent: 'withdrawn' },
};
beforeEach(() => { jest.clearAllMocks(); mockSubject.mockImplementation(async (id: string) => subjects[id]); });

describe('Wellness API by account type', () => {
  it('unauthorised callers get 401 and nothing is written', async () => {
    expect((await readiness.POST(req('/api/wellness/readiness', 'POST', undefined, { sleep: 3 }))).status).toBe(401);
    expect(svc.saveReadinessFor).not.toHaveBeenCalled();
  });
  it('an adult and a consented 15 year old can check in', async () => {
    for (const u of ['adult', 'teen']) expect((await readiness.POST(req('/api/wellness/readiness', 'POST', u, { sleep: 3 }))).status).toBe(200);
  });
  it('an under-14, an unconsented and a revoked junior are refused with 403 and nothing is written or read', async () => {
    for (const u of ['child', 'noconsent', 'revoked']) {
      for (const res of [await readiness.GET(req('/api/wellness/readiness', 'GET', u)), await readiness.POST(req('/api/wellness/readiness', 'POST', u, { sleep: 3 })), await recovery.GET(req('/api/wellness/recovery', 'GET', u)), await recovery.POST(req('/api/wellness/recovery', 'POST', u, {})), await recovery.DELETE(req('/api/wellness/recovery?id=e1', 'DELETE', u))]) {
        expect(res.status).toBe(403);
        expect((await res.json()).wellness).toBe(true);
      }
    }
    expect(svc.saveReadinessFor).not.toHaveBeenCalled();
    expect(svc.readinessToday).not.toHaveBeenCalled();
    expect(svc.saveRecoveryFor).not.toHaveBeenCalled();
    expect(svc.deleteRecoveryFor).not.toHaveBeenCalled();
  });
  it('a consented teen cannot save a free-text note, but an adult can', async () => {
    expect((await readiness.POST(req('/api/wellness/readiness', 'POST', 'teen', { sleep: 3, notes: 'sore knee' }))).status).toBe(403);
    expect(svc.saveReadinessFor).not.toHaveBeenCalled();
    expect((await readiness.POST(req('/api/wellness/readiness', 'POST', 'adult', { sleep: 3, notes: 'sore knee' }))).status).toBe(200);
  });
});
