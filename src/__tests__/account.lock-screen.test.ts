// The phone-app cookie must not skip the lock, and a locked page still offers the way out:
// a date of birth when that is missing, or the guardian email when a parent has not confirmed.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { User } from '@supabase/supabase-js';
import type { LockState } from '@/lib/account/lock';

const mockLock: { state: LockState | null } = { state: null };
const mockCookies: { app?: string } = {};

jest.mock('next/headers', () => ({
  cookies: async () => ({ get: (name: string) => (name === 'cp_app' && mockCookies.app ? { value: mockCookies.app } : undefined) }),
}));
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => undefined, push: () => undefined }), usePathname: () => '/dashboard' }));
jest.mock('next/cache', () => ({ revalidatePath: () => undefined }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
jest.mock('@/lib/community/guardian-consent', () => ({
  guardianPromptFor: async (_id: string, fallback = '') => ({ show: false, canResend: true, email: fallback || 'parent@example.com' }),
}));
jest.mock('@/lib/account/lock', () => {
  const actual = jest.requireActual('@/lib/account/lock') as typeof import('@/lib/account/lock');
  return { ...actual, accountLockFor: async () => mockLock.state };
});

import { APP_VIEW_COOKIE } from '@/lib/auth/app-view';
import { LOCK_MESSAGES } from '@/lib/account/lock';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { LockedAccount } from '@/components/layout/LockedAccount';

const user = { id: 'kid', email: 'kid@example.com', user_metadata: { guardian_email: 'parent@example.com' } } as unknown as User;
const needsParent: LockState = { locked: true, reason: 'needs_parent', junior: true, message: LOCK_MESSAGES.needs_parent };
const needsDob: LockState = { locked: true, reason: 'needs_dob', junior: false, message: LOCK_MESSAGES.needs_dob };

beforeEach(() => {
  mockCookies.app = undefined;
  mockLock.state = null;
  process.env.UNDER_18_LOCK_ENABLED = 'true';
});
afterEach(() => { delete process.env.UNDER_18_LOCK_ENABLED; });

describe('LockedAccount', () => {
  it('lets someone waiting for a parent resend the guardian email', () => {
    const html = renderToStaticMarkup(createElement(LockedAccount, { state: needsParent, guardianEmail: 'parent@example.com' }));
    expect(html).toContain('Parent or guardian email');
    expect(html).toContain('value="parent@example.com"');
    expect(html).toContain('Send confirmation');
  });

  it('shows the date-of-birth form when that is why the account is locked', () => {
    const html = renderToStaticMarkup(createElement(LockedAccount, { state: needsDob }));
    expect(html).toContain('Add your date of birth');
    expect(html).toContain('type="date"');
    expect(html).not.toContain('Send confirmation');
  });
});

describe('DashboardShell with the phone-app cookie', () => {
  it('still shows the lock, and does not show the page', async () => {
    expect(APP_VIEW_COOKIE).toBe('cp_app');
    mockCookies.app = '1';
    mockLock.state = needsParent;
    const html = renderToStaticMarkup(await DashboardShell({ user, children: createElement('p', null, 'SECRET_PAGE') }));
    expect(html).toContain('Send confirmation');
    expect(html).toContain('parent@example.com');
    expect(html).not.toContain('SECRET_PAGE');
  });

  it('shows the date-of-birth form inside the phone-app view', async () => {
    mockCookies.app = '1';
    mockLock.state = needsDob;
    const html = renderToStaticMarkup(await DashboardShell({ user, children: createElement('p', null, 'SECRET_PAGE') }));
    expect(html).toContain('type="date"');
    expect(html).not.toContain('SECRET_PAGE');
  });

  it('shows the page when the account is not locked', async () => {
    mockCookies.app = '1';
    mockLock.state = { locked: false, reason: null, junior: false, message: null };
    const html = renderToStaticMarkup(await DashboardShell({ user, children: createElement('p', null, 'SECRET_PAGE') }));
    expect(html).toContain('SECRET_PAGE');
    expect(html).not.toContain('Send confirmation');
  });
});
