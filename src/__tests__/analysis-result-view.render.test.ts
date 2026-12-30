/** @jest-environment node */
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import { AnalysisResultView } from '@/components/analyse/AnalysisResultView';
import { sidePose, SIZE, batMetrics, comparison, trend } from '@/dev-preview/fixtures';

const base = {
  title: 'Batting clip', dateLabel: 'Just analysed', mark: 72, poster: null, duration: 2.4,
  moments: [{ key: 'stance', label: 'Stance', at: 0.3 }, { key: 'key', label: 'Contact', at: 1.4 }], measuredKey: 'key',
  pose: sidePose, poseSize: SIZE, metrics: batMetrics, focus: { heading: 'Head over the front knee', cue: 'Let the front knee bend.' },
  comparison, trend, replayHref: null, drillsHref: '/academy/lessons/x',
};

describe('AnalysisResultView (live review)', () => {
  it('renders the video and says the measures belong to the measured moment', () => {
    const html = renderToStaticMarkup(h(AnalysisResultView, { ...base, src: 'blob:test' }));
    expect(html).toContain('<video');
    expect(html).toContain('Measured at contact');
    expect(html).toContain('Contact frame');
    expect(html).toContain('What the textbook says');
    expect(html).toContain('No still is available for this contact');
    expect(html).not.toContain('v8-pose-svg');
    expect(html).toContain('Academy drills for this focus');
  });
  it('without a clip it shows the plain unavailable note and still lists the measurements', () => {
    const html = renderToStaticMarkup(h(AnalysisResultView, { ...base, src: null }));
    expect(html).not.toContain('<video');
    expect(html).toContain('could not be played');
    expect(html).toContain('Measured at contact');
  });
  it('shows the contact still when one exists, and never a stick figure', () => {
    const html = renderToStaticMarkup(h(AnalysisResultView, { ...base, poster: '/site/media/net-clip-pose.png', contactStill: '/site/media/net-clip-pose.png' }));
    expect(html).toContain('/site/media/net-clip-pose.png');
    expect(html).not.toContain('v8-pose');
    expect(html).not.toContain('No still is available');
  });
  it('shows phase stills with a caption and a what-to-look-for line', () => {
    const html = renderToStaticMarkup(h(AnalysisResultView, {
      ...base,
      phaseStills: [{ key: 'stance', label: 'Stance', src: '/site/media/net-clip-pose.png' }, { key: 'contact', label: 'Contact', src: '/site/media/net-clip-pose.png' }],
    }));
    expect(html).toContain('Phase stills');
    expect(html).toContain('Stance still');
    expect(html).toContain('What to look for');
  });
  it('is mounted by AnalyseClient only behind the same low-confidence gate as the score card', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'src/components/analyse/AnalyseClient.tsx'), 'utf8');
    const i = src.indexOf('data-analysis-review');
    const block = src.slice(src.lastIndexOf('{fileShown && phase', i), i);
    expect(block).toContain('hideOverallScore(');
    expect(block).toContain('return null');
  });
});
