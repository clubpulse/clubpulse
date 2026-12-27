import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { communityHome, pillarTiles } from '../../expo/lib/pillars';

const mockAudience = { roles: ['player'] as string[], junior: false, admin: false };
const mockGetFeed = jest.fn();
function mockLink({ href, children }: { href: string; children: ReactNode }) {
  return createElement('a', { href }, children);
}

jest.mock('next/link', () => ({ __esModule: true, default: mockLink }));
jest.mock('@/lib/auth/server', () => ({ requireUser: async () => ({ id: 'user-1' }) }));
jest.mock('@/lib/nav/audience', () => ({
  getAudience: async () => ({ roles: mockAudience.roles, junior: mockAudience.junior, admin: mockAudience.admin }),
}));
jest.mock('@/lib/community/service', () => ({
  communityOpen: () => process.env.COMMUNITY_ENABLED === 'true',
  juniorsOpen: () => process.env.COMMUNITY_JUNIORS_ENABLED === 'true',
  getFeed: (...args: unknown[]) => mockGetFeed(...args),
  getViewer: jest.fn(),
  JUNIORS_OFF: 'The Community is not open to under-18s yet.',
}));

import CommunityPage from '@/app/(dashboard)/community/page';
import { CommunityReady as CommunityLayout } from '@/app/(dashboard)/community/layout';
import FeedPage from '@/app/(dashboard)/community/feed/page';
import ChallengesPage from '@/app/(dashboard)/community/challenges/page';

const sw = { store: false, deals: false, cards: false };
const tileKeys = (junior: boolean, role: 'player' | 'parent' = 'player') => {
  const t = pillarTiles('community', { roles: [role], junior, switches: sw });
  return [...t.top, ...(t.big ? [t.big] : []), ...t.rest].map((l) => l.key);
};

beforeEach(() => {
  mockAudience.roles = ['player'];
  mockAudience.junior = false;
  mockAudience.admin = false;
  delete process.env.COMMUNITY_ENABLED;
  delete process.env.COMMUNITY_JUNIORS_ENABLED;
  delete process.env.EXPO_PUBLIC_COMMUNITY_ENABLED;
  mockGetFeed.mockReset();
});

describe('Community pillar while the network flag is off', () => {
  it('shows an adult Feed and Net Challenges, not an empty pillar', async () => {
    const html = renderToStaticMarkup(await CommunityPage());
    expect(html).toContain('Feed');
    expect(html).toContain('Net Challenges');
    expect(html).toContain('href="/community/feed"');
    expect(html).toContain('href="/community/challenges"');
    expect(html).not.toContain('nothing here for your role yet');
    expect(html).not.toContain('/community/near');
  });

  it('shows a junior the explainer instead of a blank tab', async () => {
    mockAudience.junior = true;
    const html = renderToStaticMarkup(await CommunityPage());
    expect(html).toContain('The senior Community is not open to junior accounts');
    expect(html).toContain('share your progress with a parent');
    expect(html).toContain('Share with parent');
    expect(html).not.toContain('nothing here for your role yet');
    expect(html).not.toContain('href="/community/feed"');
    expect(html).not.toContain('href="/community/challenges"');
  });

  it('keeps a junior off Feed and Net Challenges when they open those addresses', async () => {
    mockAudience.junior = true;
    const html = renderToStaticMarkup(await CommunityLayout({ children: createElement('p', null, 'SECRET_CHILD') }));
    expect(html).toContain('The senior Community is not open to junior accounts');
    expect(html).not.toContain('SECRET_CHILD');
  });

  it('still renders an adult child route while the network is closed', async () => {
    const html = renderToStaticMarkup(await CommunityLayout({ children: createElement('p', null, 'SECRET_CHILD') }));
    expect(html).toContain('SECRET_CHILD');
    expect(html).not.toContain('The senior Community is not open to junior accounts');
  });

  it('shows Feed as coming soon and does not load the feed', async () => {
    const html = renderToStaticMarkup(await FeedPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain('Opens soon');
    expect(html).toContain('Before and after posts from training');
    expect(html).not.toContain('The Community is not open yet');
    expect(mockGetFeed).not.toHaveBeenCalled();
  });

  it('shows Net Challenges as coming soon and does not offer a score box', async () => {
    const html = renderToStaticMarkup(await ChallengesPage());
    expect(html).toContain('Opens soon');
    expect(html).toContain('Nothing to enter until the network opens');
    expect(html).not.toContain('The Community is not open yet');
    expect(html).not.toContain('>Enter<');
  });
});

describe('Expo Community tiles', () => {
  it('gives an adult Feed and Net Challenges when the app flag is off', () => {
    const t = pillarTiles('community', { roles: ['player'], junior: false, switches: sw });
    expect(tileKeys(false)).toEqual(['challenges', 'feed']);
    expect(t.big?.label).toBe('Feed');
    expect(t.big?.route).toBe('/community/feed');
    expect(t.top.map((l) => l.label)).toEqual(['Net Challenges']);
    expect(t.top.map((l) => l.route)).toEqual(['/net-challenges']);
    expect(tileKeys(false)).not.toContain('cv');
  });

  it('gives a junior no Feed or Net Challenges when the app flag is off', () => {
    expect(tileKeys(true)).toEqual([]);
  });

  it('keeps My Juniors for a parent and still shows the two launch tiles', () => {
    expect(tileKeys(false, 'parent')).toEqual(expect.arrayContaining(['challenges', 'feed', 'children']));
  });

  it('when the app flag is on, keeps Feed and Net Challenges and the wider network, not parked club tiles', () => {
    process.env.EXPO_PUBLIC_COMMUNITY_ENABLED = 'true';
    const got = tileKeys(false);
    expect(got).toEqual(expect.arrayContaining(['feed', 'challenges', 'nearby', 'cv', 'find-coach', 'clubs-nearby']));
    expect(got).not.toContain('club');
    expect(got).not.toContain('shifts');
    const junior = tileKeys(true);
    expect(junior).not.toContain('feed');
    expect(junior).not.toContain('challenges');
    expect(junior).not.toContain('find-coach');
  });

  it('groups the phone Community home the same way for a player and a parent', () => {
    const labels = (role: 'player' | 'parent', open: boolean) => {
      if (open) process.env.EXPO_PUBLIC_COMMUNITY_ENABLED = 'true';
      else delete process.env.EXPO_PUBLIC_COMMUNITY_ENABLED;
      return communityHome({ roles: [role], junior: false, switches: sw }).flatMap((g) => g.links.map((l) => l.label));
    };
    expect(labels('player', false)).toEqual(['Feed', 'Net Challenges']);
    expect(labels('parent', false)).toEqual(expect.arrayContaining(['Feed', 'Net Challenges', 'My Juniors']));
    const open = labels('player', true);
    for (const name of ['Feed', 'Net Challenges', 'Partnerships', 'Find a Coach', 'Looking for players', 'My Player Card', 'Nets and Games', 'Club Pages', 'Notifications and Messages']) {
      expect(open).toContain(name);
    }
    expect(open).not.toContain('My Juniors');
    expect(open).not.toContain('Parent approvals');
    expect(open).not.toContain('Clubhouse');
    const parent = labels('parent', true);
    expect(parent).toEqual(expect.arrayContaining(['My Juniors', 'Parent approvals', 'Notifications and Messages', 'Club Pages']));
    expect(parent).not.toContain('Find a Coach');
  });
});
