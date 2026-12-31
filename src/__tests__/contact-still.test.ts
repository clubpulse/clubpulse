import { SCAN_AFTER, SCAN_BEFORE, batLineAt, contactLabel, pickContact, touches, type ScanFrame } from '@/lib/analysis/contact-still';
import { impactStill } from '@/lib/net-lab/replay/events';
import type { BatLine } from '@/lib/net-lab/replay/bat';
import type { BallSample } from '@/lib/net-lab/replay/types';

// A bat standing straight up on x = 100 from the hands (y = 0) to the toe (y = 100)
const bat = { handle: { x: 100, y: 0 }, toe: { x: 100, y: 100 } };
const frame = (t: number, ball: { x: number; y: number } | null, withBat = true): ScanFrame => ({ t, ball: ball && { ...ball, r: 3 }, bat: withBat ? bat : null });

describe('the exact contact still', () => {
  it('is the first frame the ball touches the measured bat, not the swing estimate', () => {
    // The ball comes in from the left, 10 px a frame; the bat is 100 long so its half width is 6 and the ball's radius 3
    const frames = Array.from({ length: 12 }, (_, i) => frame(i / 60, { x: 40 + i * 10, y: 50 }));
    const got = pickContact(frames, 0.15);
    expect(got.kind).toBe('ball');
    // x reaches 91 (within 9 of the line) at the 6th frame (i = 6): 40 + 60 = 100 is on the line, 90 is 10 away, 91 is not hit; i = 6 first
    expect(got.time).toBeCloseTo(6 / 60);
  });
  it('catches a fast ball that passes through the bat between two frames', () => {
    const frames = [frame(0, { x: 20, y: 50 }), frame(1 / 60, { x: 60, y: 50 }), frame(2 / 60, { x: 180, y: 50 })];
    const got = pickContact(frames, 0.5);
    expect(got).toMatchObject({ time: 2 / 60, kind: 'ball' });
  });
  it('does not call the handle the blade', () => {
    const frames = [frame(0, { x: 95, y: 5 }), frame(1 / 60, { x: 95, y: 8 })];
    expect(pickContact(frames, 0.3).kind).toBe('estimated');
    expect(touches({ x: 100, y: 5, r: 3 }, bat)).toBe(false);
    expect(touches({ x: 100, y: 60, r: 3 }, bat)).toBe(true);
  });
  it('falls back to the swing estimate, labelled estimated, when the ball is not seen or never reaches the bat', () => {
    expect(pickContact([frame(0, null), frame(1 / 60, null)], 0.25)).toMatchObject({ time: 0.25, kind: 'estimated', why: 'the ball was not seen' });
    expect(pickContact([frame(0, { x: 10, y: 50 }), frame(1 / 60, { x: 20, y: 50 })], 0.25).kind).toBe('estimated');
    expect(pickContact([frame(0, { x: 100, y: 50 }, false)], 0.25)).toMatchObject({ kind: 'estimated', why: 'the bat was not measured' });
    expect(contactLabel({ time: 1, kind: 'estimated' })).toBe('At contact (estimated)');
    expect(contactLabel(null)).toBe('At contact (estimated)');
    expect(contactLabel({ time: 1, kind: 'ball' })).toBe('Ball on bat');
  });
  it('uses the bat measured on a neighbouring frame, but not one measured long ago', () => {
    const frames: ScanFrame[] = [frame(0, null), frame(0.05, null, false), frame(0.4, null, false)];
    expect(batLineAt(frames, 0.05)).toEqual(bat);
    expect(batLineAt(frames, 0.4)).toBeNull();
  });
});

describe('Net Lab impact', () => {
  const ball = (t: number, x: number, y: number): BallSample => ({ t, x, y, conf: 0.9 });
  const line = (t: number, measured: boolean): BatLine => ({ hands: { x: 0.45, y: 0.65 }, tip: { x: 0.5, y: 0.7 }, conf: 0.9, faceEnd: true, t, measured });
  // A ball coming straight down the picture, meeting the bat's toe at y = 0.7 at t = 0.5, then turning sharply
  const hit = Array.from({ length: 14 }, (_, i) => {
    const t = i * 0.05;
    return i <= 10 ? ball(t, 0.5, 0.2 + i * 0.05) : ball(t, 0.5 + (i - 10) * 0.08, 0.7 - (i - 10) * 0.05);
  });
  it('is estimated when the bat is only the forearm guess', () => {
    const got = impactStill(hit, hit.map((s) => line(s.t, false)), 0.2, 16 / 9);
    expect(got?.kind).toBe('estimated');
  });
  it('is the first fine-stepped time the ball is on a measured bat, and never later than the turn', () => {
    const turn = impactStill(hit, hit.map((s) => line(s.t, false)), 0.2, 16 / 9)!.t;
    const got = impactStill(hit, hit.map((s) => line(s.t, true)), 0.2, 16 / 9);
    expect(got?.kind).toBe('ball');
    expect(got!.t).toBeLessThanOrEqual(turn + 1e-9);
    // Finer than the 30 per second the ball is sampled at
    expect(Math.abs(got!.t * 120 - Math.round(got!.t * 120))).toBeLessThan(1);
  });
  it('is null for a leave, as before', () => {
    const straight = Array.from({ length: 14 }, (_, i) => ball(i * 0.05, 0.5, 0.2 + i * 0.05));
    expect(impactStill(straight, straight.map((s) => line(s.t, true)), 0.2, 16 / 9)).toBeNull();
  });
});

describe('the scan window', () => {
  it('reaches 0.3 s before and 0.8 s after the swing estimate, so a far clip whose estimate is early still finds the real contact', () => {
    expect(SCAN_BEFORE).toBe(0.3);
    expect(SCAN_AFTER).toBe(0.8);
  });
  it('picks a contact that is 0.6 s after the estimate', () => {
    const estimate = 1.0;
    const frames = Array.from({ length: 80 }, (_, i) => {
      const t = estimate - 0.3 + i / 60;
      return frame(t, { x: 100 - Math.abs(t - (estimate + 0.6)) * 600 * (t < estimate + 0.6 ? 1 : -1) + (t < estimate + 0.6 ? 0 : 0), y: 50 });
    });
    const got = pickContact(frames, estimate);
    expect(got.kind).toBe('ball');
    expect(got.time).toBeGreaterThan(estimate + 0.5);
    expect(got.time).toBeLessThan(estimate + 0.65);
  });
});
