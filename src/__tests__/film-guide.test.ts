import { existsSync, readFileSync } from 'fs';
import { FILM_TIPS, GUIDE_ROWS, GUIDE_SEEN_KEY, GUIDE_VIEWS, guideCardFor, guideKey } from '@/lib/analysis/film-guide';
import { LOW_FPS_MESSAGE } from '@/lib/analysis/pose-metrics';

import { join } from 'path';

describe('filming guide', () => {
  const text = [...GUIDE_VIEWS.flatMap((v) => [v.title, v.line, v.alt]), ...GUIDE_ROWS.flatMap((r) => [r.title, r.line])].join('\n');
  it('is one sheet: two real photo cards and four rows, no wizard', () => {
    expect(GUIDE_VIEWS.map((v) => [v.id, v.src])).toEqual([['side', '/site/media/how-to-film.png'], ['front', '/site/media/3d-front-on.jpg']]);
    expect(GUIDE_ROWS.map((r) => r.title)).toEqual(['Whole body in frame', 'Keep the phone steady', '60 fps or Slo-Mo', 'One ball per clip']);
    for (const v of GUIDE_VIEWS) expect(existsSync(join(process.cwd(), 'public', v.src))).toBe(true);
    for (const v of GUIDE_VIEWS) expect(v.alt.length).toBeGreaterThan(10);
  });
  it('says the short things a player needs', () => {
    expect(text).toMatch(/square of the wicket, chest height, phone level/i);
    expect(text).toMatch(/straight down the pitch, full body in frame/i);
    expect(text).toMatch(/head to feet/i);
    expect(text).toMatch(/4–6 m batting, 8–12 m bowling/);
    expect(text).toMatch(/tripod or prop it up/i);
    expect(text).toMatch(/no pan or zoom/i);
    expect(text).toMatch(/light behind camera/i);
    expect(text).toMatch(/120 fps Slo-Mo or 60 fps \(4K 60 fps if filming from far away\)/);
    expect(text).toMatch(/own footage only \(no TV clips\)/);
    expect(text).not.toMatch(/https?:\/\//);
    expect(FILM_TIPS.flatMap((tip) => tip.hints).join(' ')).toMatch(/iPhone: Settings > Camera > Record Video > 4K at 60 fps\./);
    expect(GUIDE_SEEN_KEY).toBe('shiftup.analyse.guide');
  });
  it('the component has no line drawings, no Next or Back, one Start filming button and a close button', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/analyse/FilmGuide.tsx'), 'utf8');
    expect(src).not.toMatch(/AngleDrawing|FrameDrawing|SteadyDrawing|<svg|<line|<path/);
    expect(src).not.toMatch(/Next|Back|onStep/);
    expect(src).toContain('Start filming');
    expect(src).toContain('aria-label="Close"');
    expect(src).toContain('#C6FF1A');
    expect(src).toContain('guideKey(');
  });
  it('only opens by itself on a very first visit, and is always reachable from How to film', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/analyse/AnalyseClient.tsx'), 'utf8');
    expect(src).toContain("localStorage.getItem(GUIDE_SEEN_KEY) !== 'seen'");
    expect(src).toContain("localStorage.setItem(GUIDE_SEEN_KEY, 'seen')");
    expect(src).toContain('openGuide(null)');
  });

  it('opens the card that matches the problem', () => {
    expect(guideCardFor(['feet out of frame'])).toBe('distance');
    expect(guideCardFor(['more than one person'])).toBe('distance');
    expect(guideCardFor([LOW_FPS_MESSAGE])).toBe('steady');
    expect(guideCardFor(['The phone moved. No pan or zoom.'])).toBe('steady');
    expect(guideCardFor(['This looks side-on. Switch?'])).toBe('angle');
    expect(guideCardFor(['This looks front-on. Switch?'])).toBe('angle');
    expect(guideCardFor(['feet out of frame', LOW_FPS_MESSAGE])).toBe('distance');
    expect(guideCardFor([])).toBeNull();
    expect(GUIDE_ROWS.some((r) => r.id === 'steady')).toBe(true);
  });

  it('closes on Esc and traps Tab at the ends', () => {
    expect(guideKey('Escape', false, false, false)).toBe('close');
    expect(guideKey('Tab', false, false, true)).toBe('focus-first');
    expect(guideKey('Tab', true, true, false)).toBe('focus-last');
    expect(guideKey('Tab', false, false, false)).toBeNull();
  });
});
