import { isCrossSite, safeAppPath } from '@/lib/auth/app-view';

describe('safeAppPath', () => {
  it('keeps allowed pages and their query', () => {
    expect(safeAppPath('/analyse')).toBe('/analyse');
    expect(safeAppPath('/onboarding')).toBe('/onboarding');
    expect(safeAppPath('/onboarding?edit=1')).toBe('/onboarding?edit=1');
    expect(safeAppPath('/sessions')).toBe('/sessions');
    expect(safeAppPath('/sessions/5a1f3c1e-0000-4000-8000-000000000001')).toBe('/sessions/5a1f3c1e-0000-4000-8000-000000000001');
    expect(safeAppPath('/highlights?id=abc')).toBe('/highlights?id=abc');
    expect(safeAppPath('/coaching?tab=bookings#top')).toBe('/coaching?tab=bookings');
    expect(safeAppPath('/mentor-match')).toBe('/mentor-match');
    expect(safeAppPath('/opposition-intel')).toBe('/opposition-intel');
    expect(safeAppPath('/cricket-cv')).toBe('/cricket-cv');
    expect(safeAppPath('/community/fantasy')).toBe('/community/fantasy');
  });

  it('falls back for anything else', () => {
    for (const bad of [null, undefined, '', 'https://evil.example', '//evil.example', '/\\evil.example', '/admin', '/analyse/../admin', 'analyse']) {
      expect(safeAppPath(bad)).toBe('/analyse');
    }
  });
});

describe('safeAppPath: ball replay', () => {
  const id = '3f2b8c1e-5a4d-4e6f-9b7a-1c2d3e4f5a6b';
  it('opens one ball replay, with or without embed=1', () => {
    expect(safeAppPath(`/net-lab-replay/${id}?embed=1`)).toBe(`/net-lab-replay/${id}?embed=1`);
    expect(safeAppPath(`/net-lab-replay/${id}`)).toBe(`/net-lab-replay/${id}`);
  });
  it('refuses anything else under it', () => {
    for (const bad of [
      '/net-lab-replay', '/net-lab-replay/', '/net-lab-replay/not-a-uuid?embed=1', `/net-lab-replay/${id}/extra`, `/net-lab-replay/${id}?embed=1&x=1`,
      `/net-lab-replay/${id}?next=https://evil.example`, `/net-lab-replay/${id}?embed=0`, `/net-lab-replay/../admin`, `/net-lab-replayx/${id}`, `//net-lab-replay/${id}`,
    ]) expect(safeAppPath(bad)).toBe('/analyse');
    expect(safeAppPath('/admin')).toBe('/analyse');
  });
});

describe('isCrossSite', () => {
  const own = 'https://shiftup.club';

  it('lets the app web view and our own pages through', () => {
    expect(isCrossSite(null, null, own)).toBe(false);
    expect(isCrossSite('null', 'none', own)).toBe(false);
    expect(isCrossSite(own, 'same-origin', own)).toBe(false);
  });

  it('refuses other websites', () => {
    expect(isCrossSite('https://evil.example', null, own)).toBe(true);
    expect(isCrossSite(null, 'cross-site', own)).toBe(true);
    expect(isCrossSite('https://shiftup.club.evil.example', 'same-site', own)).toBe(true);
  });
});
