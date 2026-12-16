import { DETECT_EVERY, PersonTracker, REACQUIRE_S, RtmLandmarker, boxFromJoints, keepsUp, pickPerson, plausiblePerson, type RtmParts } from '@/lib/analysis/rtm-engine';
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
    expect(p.poseCalls).toBe(21);                                    // one read a frame, and one more to check the first person is a whole person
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

const face = (cx: number, top: number, h: number) => Array.from({ length: 33 }, (_, i) => ({ x: (cx + ((i % 5) - 2) * 6) / 1280, y: (top + (i / 33) * h) / 720, z: 0, visibility: i < 11 ? 0.9 : 0.02 }));

describe('plausiblePerson', () => {
  it('rejects a face-sized box against the top edge and anything about square or wide, and keeps a standing person', () => {
    expect(plausiblePerson({ x: 600, y: 0, w: 60, h: 60 }, frame)).toBe(false);
    expect(plausiblePerson({ x: 600, y: 0, w: 40, h: 90 }, frame)).toBe(false);       // tall by shape, small and at the top edge
    expect(plausiblePerson({ x: 100, y: 200, w: 300, h: 120 }, frame)).toBe(false);
    expect(plausiblePerson({ x: 560, y: 150, w: 160, h: 420 }, frame)).toBe(true);
    expect(plausiblePerson({ x: 560, y: 0, w: 160, h: 600 }, frame)).toBe(true);      // tall, reaching the top
  });
});

describe('PersonTracker', () => {
  it('ranks the person who moves above a static one of the same size', () => {
    const t = new PersonTracker();
    for (let i = 0; i < 6; i++) t.update([det(200, 150, 100, 280), det(700 + i * 40, 150, 100, 280)]);
    expect(t.rank(frame)[0].x).toBe(700 + 5 * 40);
  });
  it('never offers a poster face, and skips blocked boxes', () => {
    const t = new PersonTracker();
    for (let i = 0; i < 4; i++) t.update([det(900, 0, 60, 60), det(300 + i * 30, 150, 100, 280)]);
    const ranked = t.rank(frame);
    expect(ranked).toHaveLength(1);
    expect(t.rank(frame, [ranked[0]])).toEqual([]);
  });
});

describe('RtmLandmarker lock', () => {
  const clock = (t: number) => ({ videoWidth: 1280, videoHeight: 720, currentTime: t } as HTMLVideoElement);

  it('does not lock onto a poster face: only a whole person is taken, and the poster is not read again and again', async () => {
    const poster = det(900, 0, 60, 60), batter = det(560, 150, 160, 420);
    const reads: Array<{ x: number }> = [];
    const parts: RtmParts = {
      detector: { engine: 'wasm', close: () => undefined, detect: async () => [poster, batter] },
      pose: { engine: 'wasm', close: () => undefined, read: async (_v, b) => { reads.push(b); return b.x < 800 ? body(640, 150, 420) : face(930, 0, 60); } },
    };
    const lm = new RtmLandmarker(parts);
    for (let i = 0; i < 10; i++) {
      const r = await lm.detect(clock(i / 30));
      expect(r.landmarks).toHaveLength(1);
      expect(r.landmarks[0][11].x * 1280).toBeLessThan(800);
    }
    expect(reads.every((b) => b.x < 800)).toBe(true);
  });

  it('a lock that stops reading as a whole person is dropped, and the whole picture is searched', async () => {
    let phase = 0;
    const left = det(200, 150, 160, 420), right = det(900, 150, 160, 420);
    const parts: RtmParts = {
      detector: { engine: 'wasm', close: () => undefined, detect: async () => (phase === 0 ? [left] : [right]) },
      pose: { engine: 'wasm', close: () => undefined, read: async (_v, b) => (b.x < 500 && phase === 1 ? face(280, 150, 40) : body(b.x + 80, b.y, b.h)) },
    };
    const lm = new RtmLandmarker(parts);
    expect((await lm.detect(clock(0))).landmarks).toHaveLength(1);
    phase = 1;                                                                    // he walks out; only someone elsewhere is left
    let found = -1;
    for (let i = 1; i <= 40 && found < 0; i++) {
      const r = await lm.detect(clock(i / 30));
      if (r.landmarks.length > 0 && r.landmarks[0][11].x * 1280 > 800) found = i / 30;
    }
    expect(found).toBeGreaterThan(0);
    expect(found).toBeLessThan(REACQUIRE_S + 0.5);
  });
});
