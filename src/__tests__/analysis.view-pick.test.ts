import { readFileSync } from 'fs';
import { join } from 'path';
import { L, VIEW_CALIBRATION, detectView, stanceFrames, viewVisible, type Landmark } from '@/lib/analysis/pose-metrics';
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
  it('uses the detected view when face and feet disagree, never asking', () => {
    const clip = Array.from({ length: 20 }, () => pose({ face: 'camera', shoulderWidth: 60, feet: 80 }));
    expect(detectView(clip, W, H).confident).toBe(false);
    expect(chooseView(clip, W, H)).toMatchObject({ kind: 'use', source: 'auto' });
  });
  it('uses the detected view on a diagonal clip, never asking', () => {
    expect(detectView(diagonal(), W, H).confident).toBe(false);
    expect(chooseView(diagonal(), W, H)).toMatchObject({ kind: 'use', source: 'auto' });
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

describe('view detection on far, front-on clips', () => {
  const hideFarHip = (lm: Landmark[]): Landmark[] => lm.map((p, i) => (i === L.rHip ? { ...p, visibility: 0.15 } : p));

  it('counts a frame with both shoulders and one hip, not only both hips', () => {
    expect(viewVisible(hideFarHip(frontOnStance()[0]))).toBe(true);
    const noHips = frontOnStance()[0].map((p, i) => (i === L.rHip || i === L.lHip ? { ...p, visibility: 0.1 } : p));
    expect(viewVisible(noHips)).toBe(false);
  });
  it('a front-on stance with the far hip below 0.5 is read only on the far path', () => {
    const clip = frontOnStance().map(hideFarHip);
    expect(detectView(clip, W, H).confident).toBe(false);
    const far = detectView(clip, W, H, undefined, true);
    expect(far).toMatchObject({ view: 'front', confident: true, face: 1 });
    expect(far.frames).toBeGreaterThanOrEqual(3);
  });
  it('a nose offset of 0.4 counts as facing the camera only on the far read', () => {
    const clip = Array.from({ length: 20 }, () => { const lm = pose({ face: 'camera', shoulderWidth: 50, feet: 8 }); lm[L.nose] = { ...lm[L.nose], x: lm[L.nose].x + (0.4 * 26) / W }; return lm; });
    expect(detectView(clip, W, H).confident).toBe(false);
    expect(detectView(clip, W, H, undefined, true)).toMatchObject({ view: 'front', confident: true });
  });

  // 30 fps for 8 s. Walk-in and pan first (the body moves and the face turns), quiet stance, swing, contact at 6 s, then follow-through in profile.
  const fps = 30;
  const times = Array.from({ length: 8 * fps }, (_, i) => i / fps);
  const contact = 6;
  const farClip = () => times.map((t) => {
    if (t < 3) return hideFarHip(pose({ face: 'profile', shoulderWidth: 90, feet: 80, swing: 60 * Math.sin(t * 9) }));
    if (t <= contact + 0.1) return hideFarHip(pose({ face: 'camera', shoulderWidth: 50, feet: 8, swing: t > contact - 0.3 ? 120 * (t - (contact - 0.3)) : 0 }));
    return hideFarHip(pose({ face: 'profile', shoulderWidth: 100, feet: 90 }));
  });
  it('with the contact time the stance window runs from 1.1 s to 0.4 s before it and ends before contact', () => {
    const clip = farClip();
    const used = stanceFrames(clip, W, H, { times, contactTime: contact });
    const idx = used.map((f) => clip.indexOf(f));
    expect(times[idx[0]]).toBeGreaterThanOrEqual(contact - 1.1 - 1e-9);
    expect(times[idx[idx.length - 1]]).toBeLessThanOrEqual(contact - 0.4 + 1e-9);
    expect(times[idx[idx.length - 1]]).toBeLessThan(contact);
  });
  it('reads front-on, confident, from that window even though the walk-in and the follow-through look side-on', () => {
    const d = detectView(farClip(), W, H, { times, contactTime: contact }, true);
    expect(d).toMatchObject({ view: 'front', confident: true, face: 1, score: 1 });
  });
  it('falls back to the older rule only when contact is unknown', () => {
    expect(stanceFrames(farClip(), W, H).length).toBeGreaterThanOrEqual(VIEW_CALIBRATION.minStance);
    expect(stanceFrames(farClip(), W, H, { times, contactTime: null })).toEqual(stanceFrames(farClip(), W, H));
  });
  it('chooseView passes the timing through and is repeatable', () => {
    const first = JSON.stringify(chooseView(farClip(), W, H, null, { times, contactTime: contact }, true));
    expect(first).toContain('"view":"front"');
    for (let i = 0; i < 10; i++) expect(JSON.stringify(chooseView(farClip(), W, H, null, { times, contactTime: contact }, true))).toBe(first);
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
  it('never interrupts an upload with a question card', () => {
    expect(src).not.toContain('How was this filmed?');
    expect(src).not.toContain('ViewQuestion');
    expect(src).not.toContain("kind === 'ask'");
  });
  it('"Not right?" re-scores with the other view and records corrected', () => {
    expect(src).toContain('Not right?');
    expect(src).toMatch(/source: 'corrected'/);
    expect(src).toContain('flipView(view)');
  });
});
