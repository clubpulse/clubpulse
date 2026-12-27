import fs from 'node:fs';
import path from 'node:path';
import { ANALYSIS } from '@/components/pillars/analysis/copy';
import { ACADEMY } from '@/components/pillars/academy/copy';
import { WELLNESS } from '@/components/pillars/wellness/copy';
import { COMMUNITY } from '@/components/pillars/community/copy';
import { publicPathways } from '@/components/pillars/academy/AcademyPage';
import { COACH_REVIEW_LESSON_IDS, getLesson } from '@/lib/academy/content';
import { FILM_TIPS, GUIDE_VIEWS } from '@/lib/analysis/film-guide';

const dir = path.join(process.cwd(), 'src/components/pillars');
const read = (rel: string) => fs.readFileSync(path.join(dir, rel), 'utf8');
const files = ['analysis/AnalysisPage.tsx', 'analysis/copy.ts', 'academy/AcademyPage.tsx', 'academy/copy.ts', 'wellness/WellnessPage.tsx', 'wellness/copy.ts', 'community/CommunityPage.tsx', 'community/copy.ts'];
const allText = files.map(read).join('\n');
const pageText = (k: object) => JSON.stringify(k);

describe('metadata', () => {
  it('uses the approved titles', () => {
    expect(ANALYSIS.metaTitle).toBe('Cricket Video Analysis | ShiftUp');
    expect(ACADEMY.metaTitle).toBe('Cricket Academy & Training Programmes | ShiftUp');
    expect(WELLNESS.metaTitle).toBe('Cricket Training Readiness & Wellness | ShiftUp');
    expect(COMMUNITY.metaTitle).toBe('Cricket Community | ShiftUp');
  });
});

describe('Analysis', () => {
  it('uses the approved process and recording guidance', () => {
    expect(ANALYSIS.process.steps.map((s) => s.title)).toEqual(['Record', 'Review', 'Practise', 'Compare']);
    expect(ANALYSIS.footage.lead).toContain('chest height');
    expect(ANALYSIS.process.accuracy).toContain('Measurement estimates depend on recording quality');
  });
  it('matches the film guide and drops precise figures and a 2D/3D toggle', () => {
    expect(GUIDE_VIEWS[0].line).toContain('chest height');
    expect(FILM_TIPS.length).toBeGreaterThan(0);
    const t = pageText(ANALYSIS);
    expect(t).not.toMatch(/\d+(\.\d+)?\s?(mph|km\/h|m\/s|cm)\b/i);
    expect(t).not.toMatch(/3D|2D|hip height|lab-grade/i);
  });
});

describe('Academy', () => {
  it('shows no pathway that includes a lesson awaiting coach review', () => {
    const held = new Set<string>(COACH_REVIEW_LESSON_IDS);
    const shown = publicPathways();
    expect(shown.length).toBeGreaterThan(0);
    for (const p of shown) for (const s of p.steps) expect(held.has(s.lessonId)).toBe(false);
  });
  it('links to lessons that exist and removes Scores and Coach AI claims', () => {
    for (const l of ACADEMY.feedback.links) expect(getLesson(l.lessonId)).toBeDefined();
    expect(pageText(ACADEMY)).not.toMatch(/Scores|Coach AI|wallet|\blive\b/i);
  });
});

describe('Wellness', () => {
  it('states the privacy wording and avoids parent-view and medical claims', () => {
    expect(WELLNESS.privacy.lines).toContain('Your personal wellness check-ins remain private to you.');
    expect(WELLNESS.privacy.lines).toContain('Junior players’ personal wellness responses are not shared through the parent progress view.');
    expect(WELLNESS.privacy.disclaimer).toBe('General preparation guidance, not medical advice.');
    const t = pageText(WELLNESS);
    expect(t).not.toMatch(/energy|parents? (can|may) (see|view)/i);
  });
  it('describes the real native questions', () => {
    expect(WELLNESS.readiness.native.rows.map((r) => r.label)).toEqual(['Sleep', 'Mood', 'Soreness']);
  });
});

describe('Community', () => {
  it('is conservative about eligibility and has no junior or native demos', () => {
    expect(COMMUNITY.who.lines.join(' ')).toMatch(/18 and over/);
    expect(COMMUNITY.who.lines.join(' ')).toMatch(/Under-18s cannot currently use Community/);
    const t = pageText(COMMUNITY);
    expect(t).not.toMatch(/Respect and Reply|parent approval|junior/i);
    expect(read('community/CommunityPage.tsx')).not.toMatch(/photos\/12/);
  });
  it('labels sample content', () => {
    expect(COMMUNITY.conversations.sample).toMatch(/Sample content/);
  });
});

describe('all pillars', () => {
  it('has no emoji, em-dashes in copy, or new ts-nocheck', () => {
    expect(allText).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(allText).not.toMatch(/—/);
    expect(allText).not.toMatch(/@ts-nocheck/);
  });
  it('renders exactly one main in the shell and one h1 per page', () => {
    expect((read('PillarShell.tsx').match(/<main/g) ?? []).length).toBe(1);
    for (const f of ['analysis/AnalysisPage.tsx', 'academy/AcademyPage.tsx', 'wellness/WellnessPage.tsx', 'community/CommunityPage.tsx']) expect((read(f).match(/<H1 /g) ?? []).length).toBe(1);
  });
  it('wires tabs with aria-controls, tabpanel and labelledby', () => {
    const t = read('Tabs.tsx');
    expect(t).toMatch(/aria-controls/);
    expect(t).toMatch(/role="tabpanel"/);
    expect(t).toMatch(/aria-labelledby/);
    expect(t).toMatch(/tabKeys/);
  });
});

describe('public wellness privacy', () => {
  it('no public site content implies parents can see wellness responses', () => {
    const t = fs.readFileSync(path.join(process.cwd(), 'src/components/v6/site-content.ts'), 'utf8');
    expect(t).not.toMatch(/Parent can view/);
    expect(t).not.toMatch(/wellness sharing off/i);
    expect(t).not.toMatch(/sleep, soreness and energy/i);
  });
  it('Community does not use the withdrawn photograph', () => {
    expect(COMMUNITY.hero.photo).not.toMatch(/05\.webp|12\.webp/);
  });
});
