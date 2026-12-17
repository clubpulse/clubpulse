// Analysis is the same set of tools on the website and the phone.
// The home of the pillar is short. Highlights and the other extras sit under More.
import { buildAudience, menuFor } from '@/lib/nav/menu';
import { pillarSections } from '@/lib/nav/pillars';
import { pillarTiles } from '../../expo/lib/pillars';

const FLAGS = ['EXTRA_TABS', 'FIXTURES', 'CLUB_PAYMENTS', 'CLUB_TAB', 'UMPIRE'].map((k) => `NEXT_PUBLIC_${k}_ENABLED`);
beforeEach(() => FLAGS.forEach((f) => { delete process.env[f]; }));

const aud = (roles: string[]) => buildAudience({ userRoles: roles, memberRoles: [], junior: false, admin: false });
const hrefs = (roles: string[]) => pillarSections('technique', aud(roles)).flatMap((s) => s.links.map((l) => l.href));
const phone = (role: 'player' | 'coach' | 'parent') => {
  const t = pillarTiles('technique', { roles: [role], junior: false, switches: { store: false, deals: false, cards: false } });
  return {
    main: [...(t.big ? [t.big.key] : []), ...t.top.map((l) => l.key)],
    more: t.more.map((l) => l.key),
    rest: t.rest.map((l) => l.key),
  };
};

const PLAYER = ['/analyse', '/coaching', '/development', '/player-report', '/coaching-history'];
const MORE = ['/highlights', '/log-performance', '/mentor-match', '/opposition-intel', '/cricket-cv'];

describe('Analysis parity', () => {
  it('gives a player the core tools, then More', () => {
    expect(hrefs(['player'])).toEqual([...PLAYER, ...MORE]);
    expect(pillarSections('technique', aud(['player'])).map((s) => s.title)).toEqual([null, 'More']);
    expect(phone('player')).toEqual({
      // Latest fix is an app screen with no website page: it sits last in the phone's Analysis grid
      main: ['analyse', 'coaching', 'development', 'report', 'progress', 'clear-fix'],
      more: ['highlights', 'log-game', 'mentor', 'opposition', 'cv'],
      rest: [],
    });
  });

  it('gives a coach Form Guide and not the player-only tools', () => {
    expect(hrefs(['coach'])).toEqual(['/analyse', '/coaching', '/player-report', '/form-guide', '/highlights', '/mentor-match', '/opposition-intel', '/cricket-cv']);
    expect(hrefs(['coach'])).not.toContain('/coaching-history');
    expect(hrefs(['coach'])).not.toContain('/development');
    expect(phone('coach').main).toEqual(['analyse', 'coaching', 'report', 'form']);
    expect(phone('coach').more).not.toContain('log-game');
    expect(phone('coach').main).not.toContain('progress');
  });

  it('gives a parent Coaching, and nothing of the playing tools', () => {
    expect(hrefs(['parent'])).toEqual(['/coaching']);
    expect(hrefs(['parent'])).not.toContain('/companion');
    expect(phone('parent').main).toEqual(['coaching']);
    expect(phone('parent').more).toEqual([]);
  });

  it('keeps More out of the main menu count only as its own section, and still lists the links', () => {
    const links = menuFor(aud(['player'])).find((g) => g.key === 'technique')!.links;
    expect(links.filter((l) => l.section === 'More').map((l) => l.href)).toEqual(MORE);
    expect(links.filter((l) => !l.section).map((l) => l.label)).toEqual(['Analyse', 'Coaching', 'Development', 'Player Report', 'My Progress']);
  });
});
