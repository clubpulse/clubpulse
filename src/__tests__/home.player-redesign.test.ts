import fs from 'fs';
import path from 'path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { tabsFor, locate } from '@/lib/nav/hubs';
import { netsSessionsThisWeek, lastSessionVideo } from '@/lib/home/nets';
import { LastSessionThumb } from '@/components/home/LastSessionThumb';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('next/link', () => ({ __esModule: true, default: ({ href, children, ...rest }: { href: string; children: unknown }) => require('react').createElement('a', { href, ...rest }, children) }));

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

describe('player tab order', () => {
  it('is Home, Analysis, Community, Wellness, Academy', () => {
    expect(tabsFor('player').map((t) => t.label)).toEqual(['Home', 'Analysis', 'Community', 'Wellness', 'Academy']);
  });
  it('keeps juniors on Home, Analysis, Academy and other roles unchanged', () => {
    expect(tabsFor('player', { junior: true }).map((t) => t.label)).toEqual(['Home', 'Analysis', 'Academy']);
    expect(tabsFor('coach')[0].label).toBeTruthy();
  });
  it('still finds the tab for a page', () => {
    expect(locate('player', '/academy/plan', '')?.tab.key).toBe('academy');
    expect(locate('player', '/community/feed', '')?.tab.key).toBe('community');
  });
  it('orders the phone footer the same way', () => {
    const src = read('expo/lib/roleTabs.ts');
    expect(src.indexOf("name: 'community'")).toBeLessThan(src.indexOf("name: 'wellness'"));
    expect(src.indexOf("name: 'wellness'")).toBeLessThan(src.indexOf("name: 'learn'"));
  });
});

describe('header chip', () => {
  it('shows a player their first name on web and phone, other roles keep the role label', () => {
    expect(read('src/components/layout/Navbar.tsx')).toMatch(/roleLabel === 'Player'\) && first \? first : roleLabel/);
    expect(read('expo/components/v6/TopBar.tsx')).toMatch(/role === 'player' && name\.trim\(\) \? name\.trim\(\)\.split/);
  });
});

// A tiny stand-in for the database client
function fake(opts: { sessions?: number | 'missing'; loose?: number; poses?: number }) {
  const q = (table: string) => {
    let isNull = false;
    const chain: Record<string, unknown> = {};
    for (const k of ['select', 'eq', 'gte']) chain[k] = () => chain;
    chain.is = () => { isNull = true; return chain; };
    chain.then = (res: (v: unknown) => unknown) => {
      if (table === 'technique_sessions') return res(opts.sessions === 'missing' ? { error: { code: '42P01', message: 'technique_sessions' }, count: null } : { error: null, count: opts.sessions ?? 0 });
      return res({ error: null, count: isNull ? opts.loose ?? 0 : opts.poses ?? 0 });
    };
    return chain;
  };
  return { from: q } as never;
}

describe('nets sessions this week', () => {
  it('counts technique sessions plus loose one-ball analyses', async () => {
    expect(await netsSessionsThisWeek(fake({ sessions: 2, loose: 3 }), 'u', '2026-12-18')).toBe(5);
  });
  it('falls back to pose analyses when the sessions table is missing', async () => {
    expect(await netsSessionsThisWeek(fake({ sessions: 'missing', poses: 4 }), 'u', '2026-12-18')).toBe(4);
  });
});

describe('last session video', () => {
  it('is null when nothing is stored, and never throws', async () => {
    const db = { from: () => { throw new Error('no table'); }, storage: { from: () => ({ createSignedUrl: async () => ({ data: null }) }) } } as never;
    expect(await lastSessionVideo(db, [])).toBeNull();
  });
  it('signs the newest stored clip with a short link', async () => {
    const signed: string[] = [];
    const db = {
      from: () => { throw new Error('skip'); },
      storage: { from: (b: string) => ({ createSignedUrl: async (p: string, s: number) => { signed.push(`${b}:${p}:${s}`); return { data: { signedUrl: `https://x.test/${p}` } }; } }) },
    } as never;
    const url = await lastSessionVideo(db, [{ created_at: '2026-12-24T10:00:00Z', result_json: { clipPath: 'u1/new.mp4' } }, { created_at: '2026-12-20T10:00:00Z', result_json: { clipPath: 'u1/old.mp4' } }]);
    expect(url).toBe('https://x.test/u1/new.mp4');
    expect(signed).toEqual(['net-lab-clips:u1/new.mp4:1800']);
  });
});

describe('Last session thumbnail', () => {
  it('draws the Ink fallback with a vector icon and no video when there is none', () => {
    const html = renderToStaticMarkup(createElement(LastSessionThumb, { src: null }));
    expect(html).toContain('data-last-session="fallback"');
    expect(html).toContain('Last session');
    expect(html).toContain('href="/analyse"');
    expect(html).not.toContain('<video');
    expect(html).toContain('<svg');
  });
  it('plays a muted inline frame when there is a signed link', () => {
    const html = renderToStaticMarkup(createElement(LastSessionThumb, { src: 'https://x.test/a.mp4?token=1' }));
    expect(html).toContain('data-last-session="video"');
    expect(html).toMatch(/<video[^>]*muted/);
    expect(html).toContain('#t=0.5');
    expect(html).toContain('one-fix-thumb');
  });
});

describe('Today view', () => {
  const today = read('src/components/home/TodayPlayer.tsx');
  const fix = read('src/components/home/OneFixCard.tsx');
  it('has the new greeting, one quiet thought and no old cards', () => {
    expect(today).toContain('Ready for nets, ');
    expect(today).toContain('Europe/London');
    expect(today).not.toContain('CRICKET QUOTE OF THE DAY');
    expect(today).not.toContain("THIS WEEK’S MOMENTUM");
    expect(today).not.toContain('Clips this week');
    expect(today).not.toContain('Open my last clip');
    expect(today).not.toContain('app-cream');
  });
  it('orders Home: technical focus, training, upcoming sessions, progress, then wellness and Coach AI', () => {
    for (const t of ['This week at nets', 'Nets sessions', 'Scores earned', 'href="/launch-scores"', 'Upcoming sessions', 'Continue training', 'Film one clip to get your first technical focus', 'data-today-row="coach-ai"', "'/companion'"]) expect(today).toContain(t);
    const at = (t: string) => today.indexOf(t);
    expect(at('Continue training')).toBeLessThan(at('Upcoming sessions'));
    expect(at('Upcoming sessions')).toBeLessThan(at('This week at nets'));
    expect(at('This week at nets')).toBeLessThan(at('data-today-row="wellness"'));
    expect(at('data-today-row="wellness"')).toBeLessThan(at('data-today-row="coach-ai"'));
    expect(today).toContain('bc-rows');
    expect(today).toContain('today-actions');
    expect(read('src/components/layout/app-v6.css')).toMatch(/@media \(min-width: 768px\)[\s\S]*\.app-v6 \.today-actions \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  });
  it('never links Home to a parked page or shows a failed request as zero', () => {
    expect(today).not.toContain('href="/availability"');
    expect(today).toContain("analyses.state === 'ok'");
    expect(today).toContain('Unavailable');
  });
  it('has the compact One Fix card with the same Why sheet', () => {
    for (const t of ['Technical focus', 'Say to yourself', 'Practise this in nets', 'Why?', 'hero-strip', 'stat-num', 'role="dialog"']) expect(fix).toContain(t);
    expect(fix).not.toContain('{fix.why}');
    expect(fix).toContain('href="/academy/plan"');
  });
  it('leaves room above the tab bar on a phone', () => {
    expect(read('src/components/layout/app-v6.css')).toContain('env(safe-area-inset-bottom)');
  });
  it('ends Player Home at the Today view, with no All player tools drawer', () => {
    const dash = read('src/app/(dashboard)/dashboard/page.tsx');
    expect(dash).toContain('<HomeTabs');
    expect(dash).not.toContain('All player tools');
    expect(dash).not.toContain('app-more');
    expect(dash).toContain('<RolePageView');
  });
  it('uses no emoji or tick glyphs', () => {
    for (const s of [today, fix, read('src/components/home/LastSessionThumb.tsx'), read('src/lib/home/nets.ts')]) expect(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B50]/u.test(s)).toBe(false);
  });
});
