import { DETECT_EVERY, RtmLandmarker, boxFromJoints, keepsUp, pickPerson, type RtmParts } from '@/lib/analysis/rtm-engine';
import type { Detection } from '@/lib/analysis/player-track';

const frame = { width: 1280, height: 720 };
const det = (x: number, y: number, w: number, h: number, score = 0.9): Detection => ({ box: { x, y, w, h }, score });
const body = (cx: number, top: number, h: number) => Array.from({ length: 33 }, (_, i) => ({ x: (cx + ((i % 5) - 2) * 6) / 1280, y: (top + (i / 33) * h) / 720, z: 0, visibility: 0.9 }));

describe('pickPerson', () => {
  it('without a last box takes the big person near the middle, not a small one at the edge', () => {
    expect(pickPerson([det(10, 300, 40, 90), det(560, 150, 160, 420)], null, frame)).toEqual({ x: 560, y: 150, w: 160, h: 420 });
  });
  it('with a last box follows the nearby person of about the same size, and never a bystander', () => {
    const last = { x: 560, y: 300, w: 80, h: 200 };
    expect(pickPerson([det(570, 305, 80, 198), det(100, 300, 80, 200)], last, frame)?.x).toBe(570);
    expect(pickPerson([det(100, 300, 80, 200)], last, frame)).toBeNull();   // 2.3 body heights away
    expect(pickPerson([det(560, 400, 30, 60)], last, frame)).toBeNull();    // right place, wrong size
  });
  it('is null with nobody in the picture', () => { expect(pickPerson([], null, frame)).toBeNull(); });
});

describe('boxFromJoints', () => {
  it('grows the joints a little and stays in the frame', () => {
    const b = boxFromJoints(body(640, 100, 400), frame)!;
    expect(b.h).toBeGreaterThan(390);
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.y + b.h).toBeLessThanOrEqual(720);
  });
  it('gives nothing when too few joints are clear', () => {
    expect(boxFromJoints(body(640, 100, 400).map((p) => ({ ...p, visibility: 0.05 })), frame)).toBeNull();
  });
});

function parts(script: { people: Detection[][] }): RtmParts & { detectCalls: number; poseCalls: number } {
  const o = { detectCalls: 0, poseCalls: 0 } as { detectCalls: number; poseCalls: number };
  return Object.assign(o, {
    detector: { engine: 'wasm', close: () => undefined, detect: async () => { const r = script.people[Math.min(o.detectCalls, script.people.length - 1)]; o.detectCalls += 1; return r; } },
    pose: { engine: 'wasm', close: () => undefined, read: async () => { o.poseCalls += 1; return body(640, 150, 420); } },
  });
}
const video = { videoWidth: 1280, videoHeight: 720 } as HTMLVideoElement;

describe('RtmLandmarker', () => {
  it('runs the detector on the first frame and then only every DETECT_EVERY frames, reading the pose every frame', async () => {
    const p = parts({ people: [[det(560, 150, 160, 420)]] });
    const lm = new RtmLandmarker(p);
    for (let i = 0; i < 20; i++) expect((await lm.detect(video)).landmarks).toHaveLength(1);
    expect(p.poseCalls).toBe(20);
    expect(p.detectCalls).toBe(Math.ceil(20 / DETECT_EVERY));
  });
  it('gives no body, and looks again at once, when nobody is found', async () => {
    const p = parts({ people: [[]] });
    const lm = new RtmLandmarker(p);
    expect((await lm.detect(video)).landmarks).toEqual([]);
    await lm.detect(video);
    expect(p.detectCalls).toBe(2);
    expect(p.poseCalls).toBe(0);
  });
  it('after reset it does not remember the last person', async () => {
    const p = parts({ people: [[det(560, 150, 160, 420)]] });
    const lm = new RtmLandmarker(p);
    await lm.detect(video); lm.reset(); await lm.detect(video);
    expect(p.detectCalls).toBe(2);
  });
});

describe('keepsUp', () => {
  it('waits for enough samples, then uses the median', () => {
    expect(keepsUp([50, 50])).toBeNull();
    expect(keepsUp(Array.from({ length: 20 }, () => 60))).toBe(true);
    expect(keepsUp(Array.from({ length: 20 }, (_, i) => (i < 8 ? 40 : 300)))).toBe(false);
  });
});
