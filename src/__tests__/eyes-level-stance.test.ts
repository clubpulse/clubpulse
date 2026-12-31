import { analyse, eyesOnBall, stanceFrames, type Landmark } from '@/lib/analysis/pose-metrics';

const W = 640;
const H = 480;

function person(opts: { eyeTilt?: number; lookDown?: boolean; handsY?: number }): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.95 }));
  const tilt = ((opts.eyeTilt ?? 0) * Math.PI) / 180;
  const eye = 18;
  lm[2] = { x: 0.5 - eye / W, y: 0.28 - Math.tan(tilt) * eye / H, visibility: 0.95 };
  lm[5] = { x: 0.5 + eye / W, y: 0.28 + Math.tan(tilt) * eye / H, visibility: 0.95 };
  lm[0] = { x: 0.5, y: opts.lookDown ? 0.34 : 0.26, visibility: 0.95 };
  lm[11] = { x: 0.42, y: 0.38, visibility: 0.95 };
  lm[12] = { x: 0.58, y: 0.38, visibility: 0.95 };
  lm[13] = { x: 0.4, y: 0.48, visibility: 0.95 };
  lm[14] = { x: 0.6, y: 0.48, visibility: 0.95 };
  lm[15] = { x: 0.46, y: opts.handsY ?? 0.55, visibility: 0.95 };
  lm[16] = { x: 0.54, y: opts.handsY ?? 0.55, visibility: 0.95 };
  lm[23] = { x: 0.45, y: 0.58, visibility: 0.95 };
  lm[24] = { x: 0.55, y: 0.58, visibility: 0.95 };
  lm[25] = { x: 0.44, y: 0.74, visibility: 0.95 };
  lm[26] = { x: 0.56, y: 0.74, visibility: 0.95 };
  lm[27] = { x: 0.43, y: 0.9, visibility: 0.95 };
  lm[28] = { x: 0.57, y: 0.9, visibility: 0.95 };
  return lm;
}

describe('batting eyes level is judged at stance', () => {
  it('reads the stance window, not the contact frames', () => {
    const times = Array.from({ length: 40 }, (_, i) => i / 25);
    const frames = times.map((t) => {
      const contact = t >= 1.2;
      return person({
        eyeTilt: contact ? 18 : 1,
        lookDown: contact,
        handsY: t < 0.7 ? 0.55 : t < 1.1 ? 0.32 : 0.62,
      });
    });
    const stance = stanceFrames(frames, W, H, { times, contactTime: 1.2 });
    expect(stance.length).toBeGreaterThan(0);
    const contactish = frames.filter((_, i) => times[i] >= 1.1);
    expect(stance.every((lm) => !contactish.includes(lm) || times[frames.indexOf(lm)] <= 0.8)).toBe(true);

    const metrics = analyse(frames, 'batting', 'right', W, H, 'drive', 'front', times, undefined, undefined, { bat: null, stanceFrom: 0, liftAt: 0.7, contactTime: 1.2 });
    const level = metrics?.find((m) => m.key === 'headLevel');
    expect(level?.label).toBe('Eyes level at stance');
    expect(level?.excused).not.toBe(true);
    expect(level?.value ?? 99).toBeLessThan(8);
  });

  it('does not penalise a head looking down at the ball at contact', () => {
    const contact = { x: 0.5 * W, y: 0.62 * H };
    const looking = person({ eyeTilt: 16, lookDown: true, handsY: 0.62 });
    const away = person({ eyeTilt: 0, lookDown: false, handsY: 0.62 });
    away[0] = { x: 0.5, y: 0.22, visibility: 0.95 };
    const onBall = eyesOnBall(looking, contact, W, H);
    const offBall = eyesOnBall(away, contact, W, H);
    expect(onBall).not.toBeNull();
    expect(offBall).not.toBeNull();
    expect(onBall as number).toBeLessThan(offBall as number);

    const times = Array.from({ length: 40 }, (_, i) => i / 25);
    const frames = times.map((t) => person({
      eyeTilt: t >= 1.2 ? 16 : 1,
      lookDown: t >= 1.2,
      handsY: t < 0.7 ? 0.55 : t < 1.1 ? 0.32 : 0.62,
    }));
    const metrics = analyse(frames, 'batting', 'right', W, H, 'drive', 'front', times, undefined, undefined, { bat: null, stanceFrom: 0, liftAt: 0.7, contactTime: 1.2, ball: { x: 0.5, y: 0.62 } });
    const level = metrics?.find((m) => m.key === 'headLevel');
    const eyes = metrics?.find((m) => m.key === 'eyesOnBall');
    expect(level?.value ?? 99).toBeLessThan(8);
    expect(eyes?.label).toBe('Eyes on the ball at contact');
    expect(eyes?.excused).not.toBe(true);
    expect(eyes?.score ?? 0).toBeGreaterThan(60);
    const noBall = analyse(frames, 'batting', 'right', W, H, 'drive', 'front', times, undefined, undefined, { bat: null, stanceFrom: 0, liftAt: 0.7, contactTime: 1.2 });
    expect(noBall?.find((m) => m.key === 'eyesOnBall')?.excused).toBe(true);
  });
});
