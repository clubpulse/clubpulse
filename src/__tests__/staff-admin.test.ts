jest.mock('next/navigation', () => ({ redirect: jest.fn() }));
jest.mock('@/lib/auth/server', () => ({ getCurrentUser: async () => null }));

const profile: { role: string | null } = { role: null };
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: profile.role ? { role: profile.role } : null }) }) }),
    }),
  }),
}));

import { isStaffAdmin } from '@/lib/auth/admin';

const STAFF = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OTHER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

beforeEach(() => {
  profile.role = null;
  delete process.env.PLATFORM_ADMIN_USER_IDS;
});

describe('isStaffAdmin', () => {
  it('allows a profile admin and an id in PLATFORM_ADMIN_USER_IDS, and nobody else', async () => {
    profile.role = 'admin';
    expect(await isStaffAdmin(STAFF)).toBe(true);
    profile.role = 'user';
    expect(await isStaffAdmin(OTHER)).toBe(false);
    profile.role = 'club_admin';
    expect(await isStaffAdmin(OTHER)).toBe(false);
    process.env.PLATFORM_ADMIN_USER_IDS = STAFF;
    profile.role = null;
    expect(await isStaffAdmin(STAFF)).toBe(true);
    expect(await isStaffAdmin(OTHER)).toBe(false);
  });
});
