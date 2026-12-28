import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PLAYERS } from '@/components/public/players/copy';
import { COACHES } from '@/components/public/coaches/copy';
import { PARENTS } from '@/components/public/parents/copy';
import { SCORES } from '@/components/public/scores/copy';
import { SAFEGUARDING } from '@/components/public/safeguarding/copy';
import { FAQ_GROUPS } from '@/components/public/faq/data';
import { PRICING } from '@/components/public/pricing/copy';
import { WELLNESS_PRIVACY } from '@/components/public/wording';
import { PLANS } from '@/lib/payments/plans';
import { gbp } from '@/components/public/prices';

const root = join(__dirname, '..', 'components', 'public');
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(root).filter((f) => /\.(ts|tsx)$/.test(f));
const all = files.map((f) => readFileSync(f, 'utf8')).join('\n');
const copy = JSON.stringify([PLAYERS, COACHES, PARENTS, SCORES, SAFEGUARDING, FAQ_GROUPS, PRICING]);

describe('Phase 3 public copy: factual corrections', () => {
  it('has no unverified claims', () => {
    for (const bad of [/Coach AI/i, /3D/, /118\.4/, /0\.12 m/, /£4\.99/, /[2-4]x Scores/i, /multiplier/i, /Live now/i, /Most popular/i, /Flagship/i, /\bRecommended\b(?! camera)/, /unlimited/i, /up to (3|5|25) /i, /Values shown on this site/i]) {
      expect(copy).not.toMatch(bad);
    }
  });
  it('does not advertise Scores amounts, rates or balances', () => {
    const s = JSON.stringify(SCORES);
    expect(s).not.toMatch(/\+\d+/);
    expect(s).not.toMatch(/£\s?\d/);
    expect(s).not.toMatch(/500 Scores/);
  });
  it('does not advertise future junior Community access or club savings', () => {
    expect(copy).not.toMatch(/20%/);
    expect(copy).not.toMatch(/will (open|be open)/i);
    expect(copy).not.toMatch(/Parents decide community/i);
    expect(JSON.stringify([PARENTS, SAFEGUARDING, FAQ_GROUPS])).toMatch(/not open to under-18s/);
  });
  it('uses the verified wellness privacy statement and never implies coaches see individual responses', () => {
    expect(WELLNESS_PRIVACY.public).toBe('Your individual wellness check-ins and personal notes remain private. Junior players’ wellness responses are not shared with parents or coaches.');
    expect(copy).not.toMatch(/Parent can view|soreness (is|shows)|squad workload|Friday Readiness/i);
  });
  it('takes Parent Pass and every plan price from the checkout plan table', () => {
    const pass = PLANS.find((p) => p.key === 'pass')!;
    expect(pass.pence).toBe(299);
    expect(all).not.toMatch(/£(2\.99|4\.99|9\.99|14\.99|19\.99)/);
    expect(gbp(pass.pence)).toBe('£2.99');
  });
  it('uses the specified headings and CTAs', () => {
    expect(PLAYERS.hero.title).toBe('Take ownership of your game.');
    expect(COACHES.hero.title).toBe('Make every session count.');
    expect(PARENTS.hero.title).toBe('Support their development.');
    expect(PLAYERS.hero.primary).toBe('Start for free');
    expect(COACHES.hero.primary).toBe('Get started as a coach');
    expect(PARENTS.hero.primary).toBe('Get started as a parent');
    expect(PRICING.hero.title).toBe('Find the right membership.');
    expect(SCORES.hero.title).toBe('Recognising your commitment to cricket.');
    expect(SAFEGUARDING.hero.title).toBe('Safeguarding at every level of cricket.');
    expect(PLAYERS.week.days.map((d) => d.name)).toEqual(['Monday', 'Wednesday', 'Friday', 'Saturday', 'Sunday']);
  });
  it('labels the coaching example as illustrative and an adult spin bowler, and shows no junior conversation', () => {
    expect(COACHES.focused.exampleLabel).toMatch(/Illustrative/);
    expect(COACHES.focused.exampleLabel).toMatch(/adult senior squad player, a spin bowler/);
    expect(JSON.stringify(COACHES)).not.toMatch(/Direct|junior (player )?conversation/i);
  });
  it('FAQ is organised under the seven required groups', () => {
    expect(FAQ_GROUPS.map((g) => g.title)).toEqual(['Getting started', 'Analysis and filming', 'Academy', 'Wellness and privacy', 'Parents and safeguarding', 'Memberships and Scores', 'Coaches and clubs']);
  });
  it('contains no emoji or em-dash in brand copy', () => {
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(copy).not.toMatch(/—/);
  });
  it('each page component renders one h1 through the shared H1 and the shell supplies one main', () => {
    for (const f of files.filter((x) => /Page\.tsx$/.test(x))) {
      const src = readFileSync(f, 'utf8');
      expect((src.match(/<H1 /g) ?? []).length + (src.match(/<h1[ >]/g) ?? []).length).toBe(1);
      expect(src).not.toMatch(/<main/);
    }
    expect((readFileSync(join(root, 'PublicShell.tsx'), 'utf8').match(/<main/g) ?? []).length).toBe(1);
  });
  it('accordion buttons expose expanded state and controls', () => {
    const a = readFileSync(join(root, 'Accordion.tsx'), 'utf8');
    expect(a).toMatch(/aria-expanded/);
    expect(a).toMatch(/aria-controls/);
    expect(a).toMatch(/role="region"/);
  });
});

describe('shared footer', () => {
  it('no longer carries the blanket illustrative statement', () => {
    const f = readFileSync(join(__dirname, '..', 'components', 'v6', 'footer.template.tsx'), 'utf8');
    expect(f).not.toMatch(/illustrative/i);
    expect(f).toMatch(/href="\/privacy"/);
  });
});
