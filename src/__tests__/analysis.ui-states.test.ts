/** @jest-environment node */
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import { AnalysisResultView } from '@/components/analyse/AnalysisResultView';
import { ReplayEmpty } from '@/components/replay/ReplayEmpty';
import { sidePose, SIZE, batMetrics, comparison, trend } from '@/dev-preview/fixtures';
import { EMPTY_TITLE } from '@/lib/replay/clip';

const base = {
  title: 'Batting clip', dateLabel: 'Just analysed', mark: 72, poster: null, duration: 2.4,
  moments: [{ key: 'stance', label: 'Stance', at: 0.3 }, { key: 'key', label: 'Contact', at: 1.4 }], measuredKey: 'key',
  pose: sidePose, poseSize: SIZE, metrics: batMetrics, focus: { heading: 'Head over the front foot', cue: 'Keep the head over the front foot.' },
  comparison, trend, replayHref: null, drillsHref: '/academy/lessons/x',
};

describe('analysis result UI states', () => {
  it('prints real measure names, values and targets, not rounded zeros', () => {
    const html = renderToStaticMarkup(h(AnalysisResultView, { ...base, src: 'blob:test' }));
    expect(html).toContain(batMetrics[0].label);
    expect(html).toContain('to');
    expect(html).not.toMatch(/>0 to 0</);
    const unitless = batMetrics.find((m) => m.unit === '');
    if (unitless) expect(html).toContain(unitless.value.toFixed(2));
  });

  it('says not enough to judge for a measure that was set aside', () => {
    const metrics = [{ ...batMetrics[0], excused: true, confidence: 'low' as const, value: 0, score: 0 }];
    const html = renderToStaticMarkup(h(AnalysisResultView, { ...base, metrics }));
    expect(html).toContain('not enough to judge');
  });

  it('still shows the measurements when there are no phase moments', () => {
    const html = renderToStaticMarkup(h(AnalysisResultView, { ...base, moments: [] }));
    expect(html).toContain('Measured at');
    expect(html).toContain(batMetrics[0].label);
  });

  it('does not print NaN for a broken mark or clock', () => {
    const html = renderToStaticMarkup(h(AnalysisResultView, { ...base, mark: Number.NaN, duration: Number.NaN }));
    expect(html).not.toContain('NaN');
    expect(html).toContain('not enough to judge');
  });

  it('captions each phase still with that phase, not the same cue three times', () => {
    const html = renderToStaticMarkup(h(AnalysisResultView, {
      ...base,
      phaseStills: [
        { key: 'stance', label: 'Stance', src: '/site/media/net-clip-pose.png' },
        { key: 'lift', label: 'Bat-lift', src: '/site/media/net-clip-pose.png' },
        { key: 'contact', label: 'Contact', src: '/site/media/net-clip-pose.png' },
      ],
    }));
    expect(html).toContain('Stance');
    expect(html).toContain('Bat-lift');
    expect(html.split(base.focus.cue).length - 1).toBeLessThan(3);
  });

  it('shows the 3D empty state with a how-to-film action', () => {
    const html = renderToStaticMarkup(h(ReplayEmpty, { onGuide: () => {} }));
    expect(html).toContain(EMPTY_TITLE);
    expect(html).toContain('How to film');
  });

  it('keeps ivory table text from landing on the white analysis panel', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'src/components/v8/v8-ivory.css'), 'utf8');
    expect(css).toContain('.app-v6 .v8-ar table td { color: #101211 !important; }');
  });

  it('keeps selected lime pills in ink, including radios whose fill is rewritten to rgb', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'src/components/v8/v8-ivory.css'), 'utf8');
    expect(css).toContain(':not([aria-checked="true"])');
    expect(css).toContain('198, 255, 26');
    expect(css).toContain('color: #0A1024 !important');
    const client = fs.readFileSync(path.join(process.cwd(), 'src/components/analyse/AnalyseClient.tsx'), 'utf8');
    expect(client).toContain("color: active ? '#0A1024'");
    expect(client).not.toContain('text-[#C6FF1A]');
  });

  it('stops Net Lab polling when a ball stays processing too long', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'src/components/analyse/NetLabClient.tsx'), 'utf8');
    expect(src).toContain('taking too long');
    expect(src).toContain('120_000');
  });

  it('does not treat a failed history read as an empty comparison', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'src/components/analyse/AnalyseClient.tsx'), 'utf8');
    expect(src).toContain("setCompare({ state: 'error' })");
    expect(src).toContain('Could not load earlier clips to compare with');
    expect(src).not.toContain('r.ok ? r.json() : { results: [] }');
  });

  it('says not enough to judge when the technique mark is missing', () => {
    const html = renderToStaticMarkup(h(AnalysisResultView, { ...base, mark: Number.NaN, src: 'blob:test' }));
    expect(html).toContain('not enough to judge');
    expect(html).not.toContain('>n/c<');
  });

  it('refuses a clip shorter than 2 seconds with a plain message', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'src/components/analyse/AnalyseClient.tsx'), 'utf8');
    expect(src).toContain('too-short');
    expect(src).toContain('at least 2 seconds');
  });
});
