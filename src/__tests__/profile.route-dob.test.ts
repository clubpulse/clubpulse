// GET /api/profile tells the phone only whether a date of birth is saved, never the date.
let dobRow: { date_of_birth: string | null } | null = null;
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: async () => ({ supabase: {}, user: { id: 'u1' } }) }));
jest.mock('@/lib/auth/onboarding', () => ({ ensureProfileAndRoles: async () => undefined }));
jest.mock('@/lib/profile/service', () => ({
  fetchProfile: async () => ({ success: true, data: { id: 'u1', full_name: 'Test Person', display_name: 'Test', email: 't@example.com' } }),
  fetchWallet: async () => ({ success: true, data: null }),
  applyProfileUpdate: async () => ({ success: true, data: {} }),
}));
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: dobRow, error: null }) }) }) }) }),
}));

import { NextRequest } from 'next/server';
import { GET } from '@/app/api/profile/route';

const call = async () => (await GET(new NextRequest('http://localhost/api/profile'))).json();

describe('GET /api/profile hasDateOfBirth', () => {
  it('is false when none is saved', async () => { dobRow = { date_of_birth: null }; expect((await call()).hasDateOfBirth).toBe(false); });
  it('is true when one is saved, and the date is not in the response', async () => {
    dobRow = { date_of_birth: '1990-12-31' };
    const body = await call();
    expect(body.hasDateOfBirth).toBe(true);
    expect(JSON.stringify(body)).not.toContain('1990');
  });
  it('is left out when the lookup finds no row, so the phone shows neither the form nor "saved"', async () => {
    dobRow = null;
    expect('hasDateOfBirth' in (await call())).toBe(false);
  });
});
