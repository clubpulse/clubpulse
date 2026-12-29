import fs from 'fs';
import path from 'path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { DrillClip } from '@/components/academy/DrillClip';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

describe('Academy V6 clean-up', () => {
  it('draws no clip box unless there is a real https clip', () => {
    expect(renderToStaticMarkup(createElement(DrillClip, { clip: null }))).toBe('');
    expect(renderToStaticMarkup(createElement(DrillClip, { clip: { title: 'x', url: null } }))).toBe('');
    expect(renderToStaticMarkup(createElement(DrillClip, { clip: { title: 'x', url: 'http://a.test/c.mp4' } }))).toBe('');
    expect(renderToStaticMarkup(createElement(DrillClip, { clip: { title: 'x', url: 'https://a.test/c.mp4' } }))).toContain('<video');
    expect(read('src/components/academy/DrillClip.tsx')).not.toContain('Clip slot');
  });

  it('has no More block on Academy Home', () => {
    const src = read('src/app/(dashboard)/academy/page.tsx');
    expect(src).toContain('sections={[]}');
    expect(src).not.toContain('pillarSections');
    expect(read('src/components/pillars/PillarPageView.tsx')).toContain('sections.length === 0 && !lead');
  });

  it('lays the lesson out as V8 paper cards', () => {
    const src = read('src/app/(dashboard)/academy/lessons/[id]/page.tsx');
    for (const t of ['#ffffff', 'rgba(16,18,17,0.18)', 'borderRadius: 0', 'Key points', 'Try it', 'Practise in Net Plan', 'Passed', 'From your coach', 'lineHeight: 1.6']) expect(src).toContain(t);
    expect(src).not.toContain('#121A36');
  });

  it('builds the quiz from V6 option buttons, not browser form controls', () => {
    const src = read('src/components/academy/LessonPlayer.tsx');
    expect(src).not.toMatch(/<fieldset|<legend|type="radio"/);
    expect(src).toContain("role=\"radio\"");
    expect(src).toContain('#C6FF1A');
    expect(src).toContain('minHeight: 52');
    expect(src).not.toMatch(/[\u2713\u2717\u2026]/);
  });

  it('tightens the phone pill bar without touching native config', () => {
    const src = read('expo/components/HubScreen.tsx');
    expect(src).toMatch(/pill: \{[^}]*paddingHorizontal: 11/);
    expect(src).toMatch(/pillText: \{[^}]*fontSize: 14[^}]*letterSpacing: 0\.6/);
    expect(src).toContain('styles.fade');
    expect(src).toMatch(/fade: \{[^}]*marginLeft: -20/);
    expect(src).not.toMatch(/row: \{[^}]*gap:/);
  });
});
