import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { LEVELS, allLessons, nextLesson, trackOf } from '@/lib/academy-v1/content';
import { FIELDING_TYPES } from '@/lib/analysis/fielding';

const root = process.cwd();
const academy = join(root, 'src/app/(dashboard)/academy');
const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : [p]; });

// A route like /academy/lesson/<id>/theory is served when a page.tsx exists with [param] folders matching it.
function served(href: string): boolean {
  const parts = href.split('?')[0].split('/').filter(Boolean).slice(1); // drop 'academy'
  const walk = (dir: string, i: number): boolean => {
    if (i === parts.length) return existsSync(join(dir, 'page.tsx'));
    const names = existsSync(dir) ? readdirSync(dir) : [];
    if (names.includes(parts[i]) && walk(join(dir, parts[i]), i + 1)) return true;
    return names.filter((n) => /^\[[^\].]+\]$/.test(n)).some((n) => walk(join(dir, n), i + 1));
  };
  return walk(academy, 0);
}

describe('Academy v1 screens', () => {
  it('serves every screen A0 to A9', () => {
    for (const href of ['/academy', '/academy/level/foundation', '/academy/level/foundation/batting', '/academy/lesson/x', '/academy/lesson/x/theory', '/academy/lesson/x/practical', '/academy/lesson/x/film', '/academy/lesson/x/done']) {
      expect({ href, served: served(href) }).toEqual({ href, served: true });
    }
    const all = files(academy).filter((f) => f.endsWith('.tsx')).map((f) => readFileSync(f, 'utf8')).join('\n') + readFileSync(join(root, 'src/components/academy/v1/AcademyHome.tsx'), 'utf8');
    for (const screen of ['A1', 'A2', 'A3', 'A4', 'A5', 'A7', 'A8', 'A9']) expect(all).toContain(`"${screen}"`);
    expect(readFileSync(join(root, 'src/components/academy/v1/AcademyHome.tsx'), 'utf8')).toContain('"A0"');
    expect(readFileSync(join(root, 'src/components/academy/v1/ConsentForm.tsx'), 'utf8')).toContain('"A0b"');
    expect(readFileSync(join(root, 'src/components/academy/v1/TheoryClient.tsx'), 'utf8')).toContain('"A6"');
  });

  it('every link in the Academy screens lands on a real page', () => {
    const sources = [
      ...files(academy).filter((f) => f.endsWith('.tsx')),
      ...['AcademyHome', 'TheoryClient', 'PracticalClient', 'FilmGate'].map((n) => join(root, `src/components/academy/v1/${n}.tsx`)),
    ];
    const seen = new Set<string>();
    for (const f of sources) {
      const text = readFileSync(f, 'utf8');
      for (const m of text.matchAll(/href=\{`(\/academy[^`]*)`\}|href="(\/academy[^"]*)"|href: `(\/academy[^`]*)`/g)) {
        const href = (m[1] ?? m[2] ?? m[3]).replace(/\$\{[^}]+\}/g, 'x');
        seen.add(href);
        expect({ f: f.replace(root, ''), href, served: served(href) }).toEqual({ f: f.replace(root, ''), href, served: true });
      }
    }
    expect(seen.size).toBeGreaterThan(8);
  });

  it('every level, track and written lesson has a destination, and the lesson order chains', () => {
    expect(LEVELS.map((l) => l.key)).toEqual(['foundation', 'club', 'performance']);
    for (const level of LEVELS) {
      expect(served(`/academy/level/${level.key}`)).toBe(true);
      expect(level.tracks).toHaveLength(4);
      for (const t of level.tracks) {
        expect(t.lessons).toHaveLength(5);
        expect(served(`/academy/level/${level.key}/${t.key}`)).toBe(true);
      }
    }
    const written = allLessons().filter((l) => l.written);
    expect(written).toHaveLength(20);
    for (const l of written) {
      expect(served(`/academy/lesson/${l.id}`)).toBe(true);
      expect(trackOf(l.id)?.level.key).toBe('foundation');
    }
    // walking next from the first lesson visits every Foundation lesson once
    let cur = written[0]; const visited = [cur.id];
    while (true) { const n = nextLesson(cur.id); if (!n || !n.written || visited.includes(n.id)) break; visited.push(n.id); cur = n; }
    expect(visited).toHaveLength(20);
  });

  it('every film step maps to an Analysis type that exists', () => {
    const known = new Set<string>(['batting', 'bowling', ...FIELDING_TYPES]);
    for (const l of allLessons().filter((x) => x.written)) expect(known.has(l.practical!.film.analysis)).toBe(true);
    const fielding = allLessons().filter((l) => l.written && ['throw', 'catch', 'ground_fielding'].includes(l.practical!.film.analysis));
    expect(fielding.length).toBeGreaterThan(0);
    expect(readFileSync(join(root, 'src/app/analyse/page.tsx'), 'utf8')).toContain('isFieldingType(type)');
  });

  it('the Academy screens label an illustration placeholder until real photography is ready', () => {
    const text = files(academy).concat(files(join(root, 'src/components/academy/v1'))).filter((f) => f.endsWith('.tsx')).map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(text).toContain('Illustration to come');
  });
});

describe('levels with no written lessons', () => {
  const { LEVELS, levelComingSoon } = jest.requireActual('@/lib/academy-v1/content') as typeof import('@/lib/academy-v1/content');
  const fs = jest.requireActual('fs') as typeof import('fs');
  const path = jest.requireActual('path') as typeof import('path');
  const src = (p: string) => fs.readFileSync(path.join(__dirname, '../app/(dashboard)/academy', p), 'utf8');
  it('Club and Performance are coming soon and Foundation is not', () => {
    expect(LEVELS.filter(levelComingSoon).map((l) => l.key)).toEqual(['club', 'performance']);
  });
  it('the level page shows only the Coming soon card for them, before any track or lesson, whether or not unlocked', () => {
    const page = src('level/[level]/page.tsx');
    expect(page.indexOf('levelComingSoon(level)')).toBeGreaterThan(-1);
    expect(page.indexOf('<ComingSoon')).toBeLessThan(page.indexOf('level.tracks.map'));
    expect(page.indexOf('levelComingSoon(level)')).toBeLessThan(page.indexOf('me.unlocked'));
  });
  it('a track page for such a level redirects to it, so no placeholder lesson title or goal is reachable', () => {
    expect(src('level/[level]/[track]/page.tsx')).toContain('if (levelComingSoon(level)) redirect(');
  });
  it('an unwritten lesson never shows its goal text, and its pages are not found', () => {
    expect(src('level/[level]/[track]/page.tsx')).toContain('{l.written && <span');
    for (const p of ['lesson/[id]/page.tsx', 'lesson/[id]/theory/page.tsx', 'lesson/[id]/practical/page.tsx', 'lesson/[id]/film/page.tsx', 'lesson/[id]/done/page.tsx']) expect(src(p)).toMatch(/written/);
  });
});
