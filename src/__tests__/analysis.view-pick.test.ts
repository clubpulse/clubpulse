import { readFileSync } from 'fs';
import { join } from 'path';
import { L, detectView, type Landmark } from '@/lib/analysis/pose-metrics';
import { VIEW_THRESHOLDS, chooseView, otherView, viewLabel } from '@/lib/analysis/view-pick';

const W = 200;
const H = 400;

// Trunk is 100 px long, so the shoulder width in pixels is the ratio x 100.
function stance(shoulderWidth: number): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.95 }));
  const put = (i: number, x: number, y: number) => { lm[i] = { x: x / W, y: y / H, visibility: 0.95 }; };
  put(L.nose, 100, 40);
  put(L.lShoulder, 100 - shoulderWidth / 2, 80); put(L.rShoulder, 100 + shoulderWidth / 2, 80);
  put(L.lElbow, 90, 120); put(L.rElbow, 110, 120); put(L.lWrist, 88, 160); put(L.rWrist, 112, 160);
  put(L.lHip, 92, 180); put(L.rHip, 108, 180); put(L.lKnee, 92, 250); put(L.rKnee, 108, 250);
  put(L.lAnkle, 90, 340); put(L.rAnkle, 110, 340);
  return lm;
}
const clip = (width: number) => Array.from({ length: 20 }, () => stance(width));

describe('auto camera view', () => {
  it('detectView reads a front-on fixture as front and confident', () => {
    const d = detectView(clip(150), W, H);
    expect(d.view).toBe('front');
    expect(d.confident).toBe(true);
  });
  it('detectView reads a side-on fixture as side and confident', () => {
    const d = detectView(clip(20), W, H);
    expect(d.view).toBe('side');
    expect(d.confident).toBe(true);
  });
  it('detectView on a diagonal fixture is not confident', () => {
    expect(detectView(clip(70), W, H).confident).toBe(false);
    expect(detectView(clip(120), W, H).confident).toBe(false);
  });
  it('uses the detected view when confident and marks it auto', () => {
    expect(chooseView(clip(150), W, H)).toMatchObject({ kind: 'use', view: 'front', source: 'auto' });
    expect(chooseView(clip(20), W, H)).toMatchObject({ kind: 'use', view: 'side', source: 'auto' });
  });
  it('asks when it is not confident, never guessing', () => {
    expect(chooseView(clip(70), W, H).kind).toBe('ask');
  });
  it('is repeatable: ten runs give the identical answer', () => {
    const first = JSON.stringify(chooseView(clip(150), W, H));
    for (let i = 0; i < 10; i++) expect(JSON.stringify(chooseView(clip(150), W, H))).toBe(first);
  });
  it('a correction or an answer wins and keeps its source', () => {
    expect(chooseView(clip(150), W, H, { view: 'side', source: 'corrected' })).toMatchObject({ kind: 'use', view: 'side', source: 'corrected' });
    expect(chooseView(clip(70), W, H, { view: 'front', source: 'asked' })).toMatchObject({ kind: 'use', view: 'front', source: 'asked' });
  });
  it('too few readable frames is left to the analysis to report', () => {
    expect(chooseView([stance(150)], W, H).kind).toBe('unread');
  });
  it('flips and labels views', () => {
    expect(otherView('side')).toBe('front');
    expect(viewLabel('front')).toBe('front-on');
    expect(VIEW_THRESHOLDS).toEqual({ confidentFront: 1.45, confidentSide: 0.28, frontLeans: 1.15 });
  });
});

describe('AnalyseClient camera view wiring', () => {
  const src = readFileSync(join(__dirname, '../components/analyse/AnalyseClient.tsx'), 'utf8');
  it('no longer renders a camera view toggle', () => {
    expect(src).not.toContain('Toggle label="Camera view"');
    expect(src).not.toContain('switch Camera view');
  });
  it('scores an upload with the auto view and records where it came from', () => {
    expect(src).toContain('chooseView(');
    expect(src).toContain('viewSource: viewSourceRef.current');
  });
  it('shows the question card when not confident', () => {
    expect(src).toContain('How was this filmed?');
    expect(src).toContain("kind === 'ask'");
  });
  it('"Not right?" re-scores with the other view and records corrected', () => {
    expect(src).toContain('Not right?');
    expect(src).toMatch(/source: 'corrected'/);
    expect(src).toContain('flipView(view)');
  });
});
