import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { InboxView } from '@/components/community/InboxView';
import { Feed } from '@/components/community/Feed';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('next/link', () => ({ __esModule: true, default: ({ href, children, ...rest }: { href: string; children: unknown }) => require('react').createElement('a', { href, ...rest }, children) }));
jest.mock('@/lib/actions/community-social', () => ({
  markNotificationsReadAction: async () => ({ success: true }),
  postAction: async () => ({ success: true }),
  likeAction: async () => ({ success: true }),
  commentAction: async () => ({ success: true }),
  loadCommentsAction: async () => [],
  reportContentAction: async () => ({ success: true }),
  blockAction: async () => ({ success: true }),
}));

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const emoji = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B50]/u;

describe('Coaching sessions page', () => {
  it('uses text-only type filters, one Scores pill in the top bar, and no Glyph icons', () => {
    const page = read('src/app/(dashboard)/coaching/page.tsx');
    expect(page).not.toContain('Glyph');
    expect(page).not.toMatch(/\{formatScores\(balance\)\} Scores/);
    expect(page).toContain('COACHING_TYPE_CONFIG[t].label');
    expect(read('src/components/coaching/CreateListingForm.tsx')).not.toContain('Glyph');
    expect(read('src/components/coaching/CoachingCard.tsx')).toContain('CoachingTypeIcon');
    expect(read('src/components/coaching/CoachingCard.tsx')).not.toContain('Glyph');
  });
});

describe('Community Inbox', () => {
  it('renders V6 Messages and Notifications cards with the existing empty copy', () => {
    const html = renderToStaticMarkup(createElement(InboxView, { threads: [], items: [], unread: 0 }));
    expect(html).toContain('Inbox');
    expect(html).toContain('Notifications and Messages');
    expect(html).toContain('Messages open once you have a Partnership.');
    expect(html).toContain('Open Partnerships');
    expect(html).toContain('Nothing yet. Partnership requests, people who accept yours, and Applause for your posts appear here.');
    expect(html).toContain('inbox-grid');
    expect(html).toContain('<svg');
    expect(emoji.test(html)).toBe(false);
  });
  it('keeps the safeguarding sentence and adds a Shield mark', () => {
    const layout = read('src/app/(dashboard)/community/layout.tsx');
    expect(layout).toContain('Worried about something? Use “Report a concern” on any post, profile or message, and the SHIFTUP team will look at it. If a child is in immediate danger, call 999.');
    expect(layout).toContain('Shield');
    expect(layout).toContain('inbox-note');
  });
});

describe('Community Feed', () => {
  it('renders a LinkedIn-style composer and post actions with no emoji', () => {
    const html = renderToStaticMarkup(createElement(Feed, {
      viewerName: 'Ishwar',
      scope: 'club',
      canFilter: { miles: false, league: false, county: false },
      posts: [{ id: 'p1', body: 'Nets tonight.', createdAt: '2026-12-27T10:00:00Z', mine: false, held: false, author: { id: 'a', name: 'Ada', club: 'Demo CC', junior: false }, likes: 2, liked: false, comments: 1 }],
    }));
    expect(html).toContain('Share something about your cricket...');
    expect(html).toContain('Post');
    expect(html).toContain('Applaud (2)');
    expect(html).toContain('Replies (1)');
    expect(html).toContain('Ada');
    expect(html).toContain('Demo CC');
    expect(html).toContain('feed-layout');
    expect(html).not.toContain('Show replies');
    expect(emoji.test(html)).toBe(false);
  });
});

describe('Community hub', () => {
  it('draws monochrome tile icons and keeps the signed-in canvas width', () => {
    const view = read('src/components/pillars/PillarPageView.tsx');
    expect(view).toContain('colour="#94A3B8"');
    expect(view).toContain('motion="none"');
    expect(view).not.toContain('--tile\': pillar.from');
    expect(read('src/components/community/XiFantasyCard.tsx')).toContain('#94A3B8');
    expect(read('src/components/layout/app-v6.css')).toContain('max-width: 1080px');
  });
});

describe('Wellness overview', () => {
  it('drops the duplicate section pills and lays Check-in beside the trend on desktop', () => {
    expect(read('src/components/wellness/v1/WellnessFrame.tsx')).not.toContain('Glyph');
    expect(read('src/app/(dashboard)/wellness/page.tsx')).toContain('wellness-overview');
    expect(read('src/components/layout/app-v6.css')).toMatch(/@media \(min-width: 768px\) \{ \.app-v6 \.wellness-overview \{ grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\)/);
  });
});
