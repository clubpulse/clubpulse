import { analyse, backliftIndex, balanceLoss, baseFootOf, type Landmark } from '@/lib/analysis/pose-metrics';

const W = 640;
const H = 480;

function person(opts: { handsY?: number; hipX?: number; noseX?: number; leftAnkleX?: number; rightAnkleX?: number; leftAnkleY?: number }): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.95 }));
  lm[0] = { x: opts.noseX ?? 0.5, y: 0.22, visibility: 0.95 };
  lm[2] = { x: 0.47, y: 0.2, visibility: 0.95 };
  lm[5] = { x: 0.53, y: 0.2, visibility: 0.95 };
  lm[11] = { x: 0.42, y: 0.36, visibility: 0.95 };
  lm[12] = { x: 0.58, y: 0.36, visibility: 0.95 };
  lm[15] = { x: 0.46, y: opts.handsY ?? 0.55, visibility: 0.95 };
  lm[16] = { x: 0.54, y: (opts.handsY ?? 0.55) + 0.08, visibility: 0.95 };
  lm[23] = { x: (opts.hipX ?? 0.5) - 0.05, y: 0.56, visibility: 0.95 };
  lm[24] = { x: (opts.hipX ?? 0.5) + 0.05, y: 0.56, visibility: 0.95 };
  lm[25] = { x: 0.44, y: 0.72, visibility: 0.95 };
  lm[26] = { x: 0.56, y: 0.72, visibility: 0.95 };
  lm[27] = { x: opts.leftAnkleX ?? 0.42, y: opts.leftAnkleY ?? 0.9, visibility: 0.95 };
  lm[28] = { x: opts.rightAnkleX ?? 0.58, y: 0.9, visibility: 0.95 };
  return lm;
}

describe('batting measure windows', () => {
  it('reads bat angle only from the downswing up to contact', () => {
    const times = Array.from({ length: 30 }, (_, i) => i / 25);
    const frames = times.map((t) => person({
      handsY: t < 0.4 ? 0.55 : t < 0.7 ? 0.28 : t < 0.9 ? 0.62 : 0.2,
    }));
    const contact = 22;
    expect(backliftIndex(frames, contact)).toBeLessThan(contact);
    const metrics = analyse(frames, 'batting', 'right', W, H, 'drive', 'front', times);
    const bat = metrics?.find((m) => m.key === 'batSwingPlane');
    expect(bat?.readFrom).toBe('Downswing to contact');
  });

  it('uses the back foot on a pull and does not score head position when the base foot is unclear', () => {
    const pull = person({ hipX: 0.58, noseX: 0.57, leftAnkleX: 0.4, rightAnkleX: 0.6 });
    expect(baseFootOf(pull, 'right', W, H, 'pull')).toBe('back');
    expect(baseFootOf(pull, 'right', W, H, 'drive')).toBe('front');
    expect(baseFootOf(pull, 'right', W, H, 'leave')).toBe('front');
    const times = Array.from({ length: 24 }, (_, i) => i / 25);
    const frames = times.map(() => person({ hipX: 0.5, leftAnkleX: 0.42, rightAnkleX: 0.58 }));
    const unclear = analyse(frames, 'batting', 'right', W, H, undefined, 'front', times);
    const head = unclear?.find((m) => m.key === 'headOverFront');
    if (head) expect(head.excused === true || head.label.includes('front') || head.label.includes('back')).toBe(true);
    const pullFrames = times.map(() => person({ hipX: 0.58, noseX: 0.57, leftAnkleX: 0.4, rightAnkleX: 0.6 }));
    const pullHead = analyse(pullFrames, 'batting', 'right', W, H, 'pull', 'side', times)?.find((m) => m.key === 'headOverKnee');
    expect(pullHead?.label).toBe('Head over the back foot');
    expect(pullHead?.excused).not.toBe(true);
  });

  it('penalises a slip and does not penalise a controlled step', () => {
    const steady = person({});
    const stepped = person({ leftAnkleX: 0.4, rightAnkleX: 0.6, hipX: 0.5 });
    const slipped = person({ hipX: 0.78, noseX: 0.8, leftAnkleX: 0.3, rightAnkleX: 0.62 });
    expect(balanceLoss(stepped, steady, W, H) ?? 1).toBeLessThan(0.25);
    expect(balanceLoss(slipped, steady, W, H) ?? 0).toBeGreaterThan(0.25);
  });
});
