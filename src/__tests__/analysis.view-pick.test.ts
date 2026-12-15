import { readFileSync } from 'fs';
import { join } from 'path';
import { VIEW_CALIBRATION, detectView, stanceFrames } from '@/lib/analysis/pose-metrics';
import { VIEW_THRESHOLDS, chooseView, otherView, viewLabel } from '@/lib/analysis/view-pick';

import { H, W, closedShoulderContactOnly, closedShoulderFrontOnDrive, diagonal, frontOnStance, openChestSideOn, pose, sideOnStance } from './fixtures/view-poses';

describe('auto camera view', () => {
  it('a front-on stance (face to camera, narrow shoulders, feet in line) reads front and confident', () => {
    const d = detectView(frontOnStance(), W, H);
    expect(d).toMatchObject({ view: 'front', confident: true, face: 1 });
    expect(d.ratio).toBeCloseTo(0.5, 1);
  });
  it('a side-on stance (profile, open chest, spread feet) reads side and confident', () => {
    expect(detectView(sideOnStance(), W, H)).toMatchObject({ view: 'side', confident: true, face: -1 });
  });
  it('an open-chest side-on reads side and confident', () => {
    expect(detectView(openChestSideOn(), W, H)).toMatchObject({ view: 'side', confident: true });
  });
  it('a closed-shoulder front-on drive reads front from the stance, not the contact frame', () => {
    const clip = closedShoulderFrontOnDrive();
    expect(stanceFrames(clip, W, H).length).toBeLessThan(clip.length - 4);
    expect(detectView(clip, W, H)).toMatchObject({ view: 'front', confident: true });
  });
  it('even the contact frames alone never read confident side-on', () => {
    const d = detectView(closedShoulderContactOnly(), W, H);
    expect(d.view === 'front' || !d.confident).toBe(true);
    expect(d.ratio).toBeCloseTo(0.2, 1);
  });
  it('shoulders alone cannot make it confident: a wide chest with the face to camera and feet in line is front-on', () => {
    const clip = Array.from({ length: 20 }, () => pose({ face: 'camera', shoulderWidth: 100, feet: 8 }));
    expect(detectView(clip, W, H)).toMatchObject({ view: 'front', confident: true });
  });
  it('asks when face and feet disagree', () => {
    const clip = Array.from({ length: 20 }, () => pose({ face: 'camera', shoulderWidth: 60, feet: 80 }));
    expect(detectView(clip, W, H).confident).toBe(false);
    expect(chooseView(clip, W, H).kind).toBe('ask');
  });
  it('asks on a diagonal clip', () => {
    expect(detectView(diagonal(), W, H).confident).toBe(false);
    expect(chooseView(diagonal(), W, H).kind).toBe('ask');
  });
  it('uses the detected view when confident and marks it auto', () => {
    expect(chooseView(frontOnStance(), W, H)).toMatchObject({ kind: 'use', view: 'front', source: 'auto' });
    expect(chooseView(sideOnStance(), W, H)).toMatchObject({ kind: 'use', view: 'side', source: 'auto' });
  });
  it('is repeatable: ten runs give the identical answer', () => {
    for (const make of [frontOnStance, sideOnStance, closedShoulderFrontOnDrive, diagonal]) {
      const first = JSON.stringify(chooseView(make(), W, H));
      for (let i = 0; i < 10; i++) expect(JSON.stringify(chooseView(make(), W, H))).toBe(first);
    }
  });
  it('a correction or an answer wins and keeps its source', () => {
    expect(chooseView(frontOnStance(), W, H, { view: 'side', source: 'corrected' })).toMatchObject({ kind: 'use', view: 'side', source: 'corrected' });
    expect(chooseView(diagonal(), W, H, { view: 'front', source: 'asked' })).toMatchObject({ kind: 'use', view: 'front', source: 'asked' });
  });
  it('too few readable frames is left to the analysis to report', () => {
    expect(chooseView([frontOnStance()[0]], W, H).kind).toBe('unread');
  });
  it('flips and labels views, and every threshold is in one block', () => {
    expect(otherView('side')).toBe('front');
    expect(viewLabel('front')).toBe('front-on');
    expect(VIEW_THRESHOLDS).toBe(VIEW_CALIBRATION);
    expect(VIEW_CALIBRATION).toMatchObject({ noseOffsetFront: 0.35, feetFront: 0.22, feetSide: 0.42, seen: 0.5 });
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
