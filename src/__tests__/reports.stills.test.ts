import { bowlingPhaseTimes, highlightJoint, phaseTimes } from '@/lib/analysis/phase-stills';
import { stillsForReport } from '@/lib/reports/builders';
import { stillsOf, stillPath, STILLS_MISSING } from '@/lib/reports/stills';
import { stillCaption, lookForLine } from '@/lib/reports/still-copy';
import { stillsAllowed } from '@/lib/reports/access';
import { L, type Landmark } from '@/lib/analysis/pose-metrics';

const W = 200;
const H = 400;

function person(over: Partial<Record<keyof typeof L, [number, number]>> = {}): Landmark[] {
  const base: Record<keyof typeof L, [number, number]> = {
    nose: [100, 40], lShoulder: [90, 80], rShoulder: [110, 80],
    lElbow: [88, 120], rElbow: [112, 120], lWrist: [86, 160], rWrist: [114, 160],
    lHip: [92, 180], rHip: [108, 180], lKnee: [92, 250], rKnee: [108, 250],
    lAnkle: [90, 340], rAnkle: [110, 340],
  };
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.95 }));
  for (const [name, index] of Object.entries(L) as [keyof typeof L, number][]) {
    const [x, y] = over[name] ?? base[name];
    lm[index] = { x: x / W, y: y / H, visibility: 0.95 };
  }
  return lm;
}

describe('phase stills', () => {
  it('keeps batting phases on measured frames and uses the ball-on-bat time when given', () => {
    const frames = [person(), person(), person({ lWrist: [86, 80], rWrist: [114, 80] }), person(), person()];
    const times = [0, 0.1, 0.2, 0.3, 0.4];
    const bowler = [
      { t: 0.00, cx: 20, cy: 80, bottom: 140, h: 80 },
      { t: 0.05, cx: 22, cy: 80, bottom: 140, h: 80 },
      { t: 0.10, cx: 40, cy: 80, bottom: 140, h: 80 },
      { t: 0.15, cx: 62, cy: 78, bottom: 138, h: 80 },
      { t: 0.20, cx: 84, cy: 70, bottom: 124, h: 80 },
      { t: 0.25, cx: 100, cy: 78, bottom: 138, h: 80 },
    ];
    const out = phaseTimes(frames, times, 4, 0.37, bowler);
    expect(out.map((p) => p.key)).toEqual(['stance', 'lift', 'contact']);
    expect(out.find((p) => p.key === 'stance')?.time).toBe(0.10);
    expect(out.find((p) => p.key === 'lift')?.time).toBe(0.20);
    expect(out[out.length - 1].time).toBe(0.37);
    expect(phaseTimes(frames, times, 4, 0.37).map((p) => p.key)).toEqual(['contact']);
  });

  it('reads bowling phases from release and foot landmarks, and leaves unread phases out', () => {
    const frames: Landmark[][] = [];
    const times: number[] = [];
    for (let i = 0; i < 8; i++) {
      frames.push(person({ lAnkle: [90, 260], rWrist: [114, 20], rElbow: [112, 50] }));
      times.push(i / 25);
    }
    frames.push(person({ lAnkle: [120, 340], rWrist: [114, 150], rElbow: [112, 120] }));
    times.push(8 / 25);
    frames.push(person({ lAnkle: [130, 345], rWrist: [114, 70], rElbow: [112, 40] }));
    times.push(9 / 25);
    frames.push(person({ lAnkle: [130, 346], rWrist: [114, 10], rElbow: [112, 40] }));
    times.push(10 / 25);
    frames.push(person({ lAnkle: [130, 346], rWrist: [90, 160], rElbow: [100, 120] }));
    times.push(11 / 25);
    const out = bowlingPhaseTimes(frames, times, 'right', W, H);
    expect(out.some((p) => p.key === 'release')).toBe(true);
    expect(out.every((p) => times.includes(p.time))).toBe(true);
    expect(bowlingPhaseTimes([], [], 'right', W, H)).toEqual([]);
  });

  it('parses saved still paths and refuses path traversal', () => {
    expect(stillsOf({ stills: { stance: 'u1/a1/stance.jpg', contact: '../x.jpg', contactKind: 'ball' } })).toMatchObject({ stance: 'u1/a1/stance.jpg', contact: null, contactKind: 'ball' });
    expect(stillPath('u1', 'a1', 'release')).toBe('u1/a1/release.jpg');
    expect(stillsForReport({ stills: {} }, {}).saved).toBe(false);
    expect(STILLS_MISSING).toBe('Stills not available for this older clip.');
  });

  it('captions a still with the One Fix and names what to look for', () => {
    expect(stillCaption('contact', 'Keep your head still.', 'ball')).toContain('Ball on bat');
    expect(lookForLine('Keep your head still.', 'Head still')).toContain('What to look for');
    expect(highlightJoint('headStability', 'right')).toBe(0);
  });

  it('hides junior stills from a coach or parent without photo consent', () => {
    expect(stillsAllowed({ junior: true, photoConsent: false, viewer: 'parent' })).toBe(false);
    expect(stillsAllowed({ junior: true, photoConsent: true, viewer: 'coach' })).toBe(true);
    expect(stillsAllowed({ junior: null, photoConsent: true, viewer: 'coach' })).toBe(true);
    expect(stillsAllowed({ junior: null, photoConsent: false, viewer: 'coach' })).toBe(false);
  });
});
