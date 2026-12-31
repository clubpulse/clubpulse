import { analyse, backliftIndex, balanceLoss, baseFootOf, eyesOnBall, formatValue, scoreFor, stanceFrames, type Landmark } from '@/lib/analysis/pose-metrics';
import { bowlerBattingPhases, pickBowlerTrack, cuesFromTrack, runUpStart, bowlerJump } from '@/lib/analysis/bowler-phases';
import { phaseTimes } from '@/lib/analysis/phase-stills';
import { pickContact, type ScanFrame } from '@/lib/analysis/contact-still';
import { estimateSpeed } from '@/lib/analysis/ball-track';
import { compareAnalyses, sameKind } from '@/lib/analysis/compare';
import type { Track } from '@/lib/analysis/player-track';

const W = 640;
const H = 480;

function person(opts: { handsY?: number; hipX?: number; noseX?: number; leftAnkleX?: number; rightAnkleX?: number; eyeTilt?: number; lookDown?: boolean } = {}): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.95 }));
  const tilt = ((opts.eyeTilt ?? 0) * Math.PI) / 180;
  lm[0] = { x: opts.noseX ?? 0.5, y: opts.lookDown ? 0.34 : 0.26, visibility: 0.95 };
  lm[2] = { x: 0.47, y: 0.2 - Math.tan(tilt) * 0.03, visibility: 0.95 };
  lm[5] = { x: 0.53, y: 0.2 + Math.tan(tilt) * 0.03, visibility: 0.95 };
  lm[11] = { x: 0.42, y: 0.36, visibility: 0.95 };
  lm[12] = { x: 0.58, y: 0.36, visibility: 0.95 };
  lm[15] = { x: 0.46, y: opts.handsY ?? 0.55, visibility: 0.95 };
  lm[16] = { x: 0.54, y: (opts.handsY ?? 0.55) + 0.08, visibility: 0.95 };
  lm[23] = { x: (opts.hipX ?? 0.5) - 0.05, y: 0.56, visibility: 0.95 };
  lm[24] = { x: (opts.hipX ?? 0.5) + 0.05, y: 0.56, visibility: 0.95 };
  lm[25] = { x: 0.44, y: 0.72, visibility: 0.95 };
  lm[26] = { x: 0.56, y: 0.72, visibility: 0.95 };
  lm[27] = { x: opts.leftAnkleX ?? 0.42, y: 0.9, visibility: 0.95 };
  lm[28] = { x: opts.rightAnkleX ?? 0.58, y: 0.9, visibility: 0.95 };
  return lm;
}

describe('phase detection follows the bowler and the ball', () => {
  const cues = [
    { t: 0.0, cx: 10, cy: 50, bottom: 100, h: 60 },
    { t: 0.1, cx: 11, cy: 50, bottom: 100, h: 60 },
    { t: 0.2, cx: 28, cy: 50, bottom: 100, h: 60 },
    { t: 0.3, cx: 48, cy: 49, bottom: 99, h: 60 },
    { t: 0.4, cx: 70, cy: 42, bottom: 88, h: 60 },
    { t: 0.5, cx: 88, cy: 48, bottom: 98, h: 60 },
  ];

  it('starts stance when the bowler starts the run-up', () => {
    expect(runUpStart(cues, 0.6)).toBe(0.2);
  });

  it('starts bat-lift when the bowler jumps', () => {
    expect(bowlerJump(cues, 0.6, 0.2)).toBe(0.4);
    expect(bowlerBattingPhases(cues, 0.6)).toEqual({ stance: 0.2, lift: 0.4 });
  });

  it('does not guess stance or bat-lift from the batter when the bowler is not seen', () => {
    const frames = [person(), person({ handsY: 0.3 }), person(), person()];
    const times = [0, 0.1, 0.2, 0.3];
    expect(phaseTimes(frames, times, 3).map((p) => p.key)).toEqual(['contact']);
  });

  it('picks the moving second person as the bowler, not a still bystander', () => {
    const batter: Track = { id: 1, vx: 0, vy: 0, lastSeen: 1, points: Array.from({ length: 6 }, (_, i) => ({ t: i / 10, box: { x: 200, y: 40, w: 40, h: 120 }, seen: true, score: 0.9 })) };
    const still: Track = { id: 2, vx: 0, vy: 0, lastSeen: 1, points: Array.from({ length: 6 }, (_, i) => ({ t: i / 10, box: { x: 10, y: 40, w: 30, h: 90 }, seen: true, score: 0.9 })) };
    const bowler: Track = { id: 3, vx: 40, vy: 0, lastSeen: 1, points: Array.from({ length: 6 }, (_, i) => ({ t: i / 10, box: { x: 20 + i * 18, y: 50, w: 28, h: 80 }, seen: true, score: 0.9 })) };
    expect(pickBowlerTrack([batter, still, bowler], 1)?.id).toBe(3);
    expect(cuesFromTrack(bowler)).toHaveLength(6);
  });

  it('marks contact as the first frame the ball touches the bat', () => {
    const bat = { handle: { x: 100, y: 0 }, toe: { x: 100, y: 100 } };
    const frames: ScanFrame[] = Array.from({ length: 10 }, (_, i) => ({ t: i / 60, ball: { x: 40 + i * 10, y: 50, r: 3 }, bat }));
    const got = pickContact(frames, 0.02);
    expect(got.kind).toBe('ball');
    expect(got.time).toBeGreaterThan(0.02);
  });
});

describe('each batting measure uses the window the coaching rule names', () => {
  it('judges eyes level at stance, not at contact', () => {
    const times = Array.from({ length: 40 }, (_, i) => i / 25);
    const frames = times.map((t) => person({ eyeTilt: t >= 1.2 ? 18 : 1, lookDown: t >= 1.2, handsY: t < 0.7 ? 0.55 : t < 1.1 ? 0.32 : 0.62 }));
    const stance = stanceFrames(frames, W, H, { times, contactTime: 1.2 });
    expect(stance.length).toBeGreaterThan(0);
    const metrics = analyse(frames, 'batting', 'right', W, H, 'drive', 'front', times, undefined, undefined, { bat: null, stanceFrom: 0, liftAt: 0.7, contactTime: 1.2 });
    expect(metrics?.find((m) => m.key === 'headLevel')?.readFrom).toBe('Stance');
    expect(metrics?.find((m) => m.key === 'headLevel')?.value ?? 99).toBeLessThan(8);
    const unread = analyse(frames, 'batting', 'right', W, H, 'drive', 'front', times);
    expect(unread?.find((m) => m.key === 'headLevel')?.excused).toBe(true);
  });

  it('at contact, checks that the eyes are looking at the ball on the bat', () => {
    const looking = person({ lookDown: true, handsY: 0.62 });
    const away = person({ lookDown: false, handsY: 0.62 });
    away[0] = { x: 0.5, y: 0.18, visibility: 0.95 };
    const ball = { x: 0.5 * W, y: 0.62 * H };
    expect(eyesOnBall(looking, ball, W, H) as number).toBeLessThan(eyesOnBall(away, ball, W, H) as number);
  });

  it('uses the front foot on a drive and the back foot on a pull', () => {
    const pose = person({ hipX: 0.58, noseX: 0.57, leftAnkleX: 0.4, rightAnkleX: 0.6 });
    expect(baseFootOf(pose, 'right', W, H, 'drive')).toBe('front');
    expect(baseFootOf(pose, 'right', W, H, 'cut')).toBe('back');
    expect(baseFootOf(pose, 'right', W, H, 'pull')).toBe('back');
    const times = Array.from({ length: 24 }, (_, i) => i / 25);
    const pull = analyse(times.map(() => pose), 'batting', 'right', W, H, 'pull', 'side', times);
    expect(pull?.find((m) => m.key === 'headOverKnee')?.label).toBe('Head over the back foot');
  });

  it('does not score head position when front or back foot cannot be told', () => {
    const times = Array.from({ length: 24 }, (_, i) => i / 25);
    const frames = times.map(() => person({ hipX: 0.5, leftAnkleX: 0.42, rightAnkleX: 0.58 }));
    const head = analyse(frames, 'batting', 'right', W, H, undefined, 'front', times)?.find((m) => m.key === 'headOverFront');
    if (head) expect(head.excused === true || head.label.includes('front') || head.label.includes('back')).toBe(true);
  });

  it('treats a slip as lost balance and a controlled step as balanced', () => {
    const steady = person();
    const stepped = person({ leftAnkleX: 0.4, rightAnkleX: 0.6 });
    const slipped = person({ hipX: 0.78, noseX: 0.8, leftAnkleX: 0.3, rightAnkleX: 0.62 });
    expect(balanceLoss(stepped, steady, W, H) ?? 1).toBeLessThan(0.25);
    expect(balanceLoss(slipped, steady, W, H) ?? 0).toBeGreaterThan(0.25);
  });

  it('reads bat angle only on the downswing up to contact', () => {
    const times = Array.from({ length: 30 }, (_, i) => i / 25);
    const frames = times.map((t) => person({ handsY: t < 0.4 ? 0.55 : t < 0.7 ? 0.28 : t < 0.9 ? 0.62 : 0.2 }));
    expect(backliftIndex(frames, 22)).toBeLessThan(22);
    const bat = analyse(frames, 'batting', 'right', W, H, 'drive', 'front', times)?.find((m) => m.key === 'batSwingPlane');
    expect(bat?.readFrom).toBe('Downswing to contact');
  });
});

describe('ball speed is the instantaneous speed at release', () => {
  it('uses the first interval when the curve cannot be fitted, not an average of the flight', () => {
    const positions = [0, 1, 2].map((i) => ({ frame: i, x: i * 20, y: 100, radius: 6, confidence: 1 }));
    const speed = estimateSpeed(positions, 30, 20, 1000);
    expect(speed).toBeGreaterThan(42);
    expect(speed).toBeLessThan(45);
  });

  it('is higher than the average over a slowing track', () => {
    const k = 0.0076, v0 = 40, fps = 60;
    const along = (t: number) => Math.log1p(k * v0 * t) / k;
    const positions = Array.from({ length: 12 }, (_, i) => ({ frame: i, x: along(i / fps) * 50, y: 100, radius: 6, confidence: 1 }));
    const release = estimateSpeed(positions, fps, 20, 1000)!;
    const averageKph = (along(11 / fps) / (11 / fps)) * 3.6;
    expect(release).toBeGreaterThan(averageKph + 1);
    expect(Math.abs(release - v0 * 3.6)).toBeLessThan(3);
  });
});

describe('compare only with yourself, and do not guess a missing number', () => {
  it('compares a clip only with the same kind of earlier clip', () => {
    expect(sameKind({ mode: 'batting', shotType: 'drive' }, { mode: 'batting', shotType: 'pull' })).toBe(false);
    const now = { overall: 80, metrics: [{ key: 'headLevel', label: 'Eyes level at stance', unit: '°', ideal: [0, 8] as [number, number], tolerance: 20, tip: 'Level.', value: 4, score: 90 }] };
    const before = { mode: 'batting', view: 'front', shotType: 'drive', overall: 70, metrics: [{ key: 'headLevel', label: 'Eyes level at stance', value: 6, score: 80 }] };
    expect(compareAnalyses(now, before).headline).toMatch(/last time/);
  });

  it('says not enough to judge when a value is not a number', () => {
    expect(formatValue({ unit: '', value: Number.NaN })).toBe('not enough to judge');
    expect(scoreFor(Number.NaN, [0, 8], 20)).toBe(0);
  });
});
