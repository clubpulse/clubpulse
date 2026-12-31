import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { figureFrame, type P3 } from '@/lib/replay/ground';
import { OneEuro, batFor, bodyStats, figureSequence, smoothPoses } from '@/lib/replay/figure';
import { EMPTY_TITLE, pickReplayClip, replayClip } from '@/lib/replay/clip';
import { ReplayEmpty } from '@/components/replay/ReplayEmpty';
import { standing, standingWorld } from './helpers/replay-frames';

const standsUp = (frame: P3[], opts = {}) => {
  const s = bodyStats(figureFrame(frame, opts));
  expect(s.height).toBeGreaterThanOrEqual(1.6);
  expect(s.height).toBeLessThanOrEqual(1.9);
  expect(s.shoulders).toBeGreaterThanOrEqual(0.3);
  expect(s.shoulders).toBeLessThanOrEqual(0.5);
  expect(s.farthest).toBeLessThanOrEqual(1.0);
};

describe('figureFrame stands a body up', () => {
  it('for a 16:9 landscape frame', () => standsUp(standing(1920, 1080, 0.7, 0.02), { size: [1920, 1080] }));
  it('for a portrait frame', () => standsUp(standing(1080, 1920, 0.7, 0.02), { size: [1080, 1920] }));
  it('for a far frame with junk depth', () => standsUp(standing(1920, 1080, 0.12, 0.3), { size: [1920, 1080] }));
  it('for a far frame with no depth at all', () => standsUp(standing(1920, 1080, 0.12, 0), { size: [1920, 1080] }));
  it('for real world points in metres', () => standsUp(standingWorld(), { world: true }));
  it('for real world points that are in the wrong units', () => standsUp(standingWorld().map(([x, y, z]) => [x * 100, y * 100, z * 100] as P3), { world: true }));
  it('keeps the feet on the ground and the hips over the origin', () => {
    const p = figureFrame(standing(1920, 1080, 0.7), { size: [1920, 1080] });
    expect(Math.min(...[27, 28, 29, 30, 31, 32].map((i) => p[i].y))).toBeCloseTo(0);
    expect((p[23].x + p[24].x) / 2).toBeCloseTo(0);
    expect((p[23].z + p[24].z) / 2).toBeCloseTo(0);
  });
  it('never lets depth run past half a metre of the hips for picture points', () => {
    const p = figureFrame(standing(1920, 1080, 0.12, 0.5), { size: [1920, 1080] });
    expect(Math.max(...p.map((q) => Math.abs(q.z)))).toBeLessThanOrEqual(0.5 + 0.2);
  });
  it('survives non-numbers', () => {
    const f = standing(1920, 1080, 0.7); f[15] = [NaN, Infinity, NaN];
    standsUp(f, { size: [1920, 1080] });
  });
  it('is not stretched by the picture shape', () => {
    const a = bodyStats(figureFrame(standing(1920, 1080, 0.7), { size: [1920, 1080] }));
    const b = bodyStats(figureFrame(standing(1080, 1920, 0.7), { size: [1080, 1920] }));
    expect(Math.abs(a.shoulders - b.shoulders)).toBeLessThan(0.02);
  });
});

describe('figureSequence', () => {
  const world = (): P3[] => standingWorld();
  it('turns a right-hander so the left shoulder points down the pitch, and a left-hander so the right one does', () => {
    const right = figureSequence([world(), world(), world(), world()], { world: true, hand: 'right' });
    expect(right[0][11].z).toBeGreaterThan(right[0][12].z);
    const left = figureSequence([world(), world(), world(), world()], { world: true, hand: 'left' });
    expect(left[0][12].z).toBeGreaterThan(left[0][11].z);
    expect(Math.abs(right[0][11].x - right[0][12].x)).toBeLessThan(0.02);
  });
  it('keeps every frame standing on y = 0 and every joint within a metre of the hips', () => {
    const frames = Array.from({ length: 10 }, (_, i) => standing(1920, 1080, 0.7, 0.05 * i));
    for (const pose of figureSequence(frames, { size: [1920, 1080], hand: 'right' })) {
      const s = bodyStats(pose);
      expect(Math.min(...[27, 28, 29, 30, 31, 32].map((j) => pose[j].y))).toBeCloseTo(0);
      expect(s.farthest).toBeLessThanOrEqual(1.05);
    }
  });
  it('smooths jitter and leaves a still body alone', () => {
    const f = new OneEuro();
    const still = Array.from({ length: 6 }, () => f.next(1, 1 / 15));
    expect(still.every((v) => v === 1)).toBe(true);
    const jitter = Array.from({ length: 20 }, (_, i) => (i % 2 ? 0.02 : -0.02));
    const g = new OneEuro(); const out = jitter.map((v) => g.next(v, 1 / 15));
    expect(Math.max(...out.slice(4).map(Math.abs))).toBeLessThan(0.02);
    expect(smoothPoses([])).toEqual([]);
  });
  it('puts a bat of about 0.87 m in the hands, pointing down', () => {
    const pose = figureSequence([world(), world(), world()], { world: true })[0];
    const { handle, toe } = batFor(pose);
    expect(Math.hypot(toe.x - handle.x, toe.y - handle.y, toe.z - handle.z)).toBeCloseTo(0.87, 1);
    expect(toe.y).toBeLessThan(handle.y);
  });
});

describe('which clip is good for 3D', () => {
  const frames = (n: number, share: number) => Array.from({ length: n }, () => standing(1920, 1080, share));
  const good = () => ({ keypoints: frames(8, 0.7), world: Array.from({ length: 8 }, standingWorld), frameSize: [1920, 1080], hand: 'left', clipSpan: [1, 3] });
  it('accepts a close-range clip with world points and keeps its hand and span', () => {
    const c = replayClip(good());
    expect(c).not.toBeNull();
    expect(c?.hand).toBe('left');
    expect(c?.span).toEqual([1, 3]);
  });
  it('refuses a far clip, a clip with no world points, an old clip, and a clip with the body out of the picture', () => {
    expect(replayClip({ ...good(), range: 'far' })).toBeNull();
    expect(replayClip({ ...good(), frameSize: undefined })).toBeNull();
    expect(replayClip({ keypoints: frames(8, 0.7) })).toBeNull();
    expect(replayClip({ ...good(), keypoints: frames(8, 0.12) })).toBeNull();
    expect(replayClip({ ...good(), keypoints: frames(8, 1.4) })).toBeNull();
    expect(replayClip({ ...good(), world: Array.from({ length: 8 }, () => Array.from({ length: 33 }, () => [0, 0, 0])) })).toBeNull();
  });
  it('falls back to the flat picture points when no depth was saved, so a new analysis still has a replay', () => {
    for (const world of [undefined, [], 'nope', Array.from({ length: 3 }, standingWorld)]) {
      const c = replayClip({ ...good(), world });
      expect(c).not.toBeNull();
      expect(c?.flat).toBe(true);
      expect(c?.world).toHaveLength(8);
      expect(c?.world.every((f) => f.every((p) => p[2] === 0))).toBe(true);
      // The body is a believable size on the pitch: standing about as tall as a person, hips at the origin
      const f = c!.world[0];
      expect(Math.max(...f.map((p) => p[1])) - Math.min(...f.map((p) => p[1]))).toBeGreaterThan(1.2);
      expect(Math.max(...f.map((p) => p[1])) - Math.min(...f.map((p) => p[1]))).toBeLessThan(2.4);
      expect(((f[23][0] + f[24][0]) / 2)).toBeCloseTo(0);
      standsUp(f as P3[], { world: true });
    }
    expect(replayClip(good())?.flat).toBeUndefined();
  });
  it('still refuses a far clip or a clip with the body out of the picture when there is no depth', () => {
    expect(replayClip({ ...good(), world: undefined, range: 'far' })).toBeNull();
    expect(replayClip({ ...good(), world: undefined, keypoints: frames(8, 0.12) })).toBeNull();
  });
  it('skips a newer far clip and uses the latest good one', () => {
    const picked = pickReplayClip([{ result_json: { ...good(), range: 'far' } }, { result_json: { keypoints: frames(8, 0.7) } }, { result_json: good() }]);
    expect(picked?.keypoints).toHaveLength(8);
  });
  it('shows the calm empty state when no clip is good enough', () => {
    expect(pickReplayClip([])).toBeNull();
    expect(pickReplayClip([{ result_json: { ...good(), range: 'far' } }, null])).toBeNull();
    const html = renderToStaticMarkup(createElement(ReplayEmpty, { onGuide: () => undefined }));
    expect(html).toContain(EMPTY_TITLE);
    expect(EMPTY_TITLE).toBe('Film closer to see your 3D replay');
    expect(html).toContain('How to film');
  });
});

describe('one page for 2D and 3D', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { urlForView, viewFromSearch } = require('@/components/replay/ClipWorkspace');
  it('keeps the view in a query parameter, so back works, and keeps the other parameters', () => {
    expect(urlForView('https://www.shiftup.club/analyse?part=pose', '3d')).toBe('/analyse?part=pose&view=3d');
    expect(urlForView('https://www.shiftup.club/analyse?part=pose&view=3d', '2d')).toBe('/analyse?part=pose');
    expect(viewFromSearch('?view=3d')).toBe('3d');
    expect(viewFromSearch('')).toBe('2d');
  });
});

describe('what the analysis keeps for the replay', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { sampleWorld, sampleKeypoints, sampleIndexes } = require('@/lib/analysis/keypoints');
  const frame = (n: number) => Array.from({ length: 33 }, () => ({ x: n, y: n, z: n }));
  it('samples the world points at the same frames as the picture points', () => {
    const frames = Array.from({ length: 100 }, (_, i) => frame(i / 100));
    expect(sampleWorld(frames).map((f: number[][]) => f[0][0])).toEqual(sampleKeypoints(frames).map((f: number[][]) => f[0][0]));
    expect(sampleIndexes(100)).toHaveLength(24);
  });
  it('drops the whole world sample when any sampled frame has none', () => {
    const frames: Array<ReturnType<typeof frame> | null> = Array.from({ length: 10 }, (_, i) => frame(i));
    frames[0] = null;
    expect(sampleWorld(frames)).toEqual([]);
  });
});

jest.mock('@/components/analyse/AnalyseClient', () => ({ AnalyseClient: () => null }));
jest.mock('next/navigation', () => ({ redirect: jest.fn() }));

describe('the 2D/3D switch does not navigate or fetch', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require('fs'), path = require('path');
  const src: string = fs.readFileSync(path.join(__dirname, '../components/replay/ClipWorkspace.tsx'), 'utf8');
  const showBody = src.slice(src.indexOf('const show = useCallback'), src.indexOf('useEffect(() => {\n    const onPop'));
  it('changes view with client state and a shallow history push, with no router call and no fetch', () => {
    expect(showBody).toContain('window.history.pushState');
    expect(showBody).not.toMatch(/fetch\(|router\.|location\.(href|assign|replace)\s*=/);
    expect(src).not.toContain('next/link');
    expect(src).not.toContain('useRouter');
  });
  it('fetches the latest clip whenever 3D is shown with none in memory, and a failed response still settles', () => {
    expect(src.match(/fetch\(/g)).toHaveLength(1);
    expect(src).toContain("if (view !== '3d' || clipRef.current) return;");
    expect(src).toContain('if (!res.ok) { onClip({ id: 0, replay: null }); return; }');
  });
  it('shows the same clip in both views: one clip object, keyed by its id', () => {
    expect(src).toContain('onClip={onClip}');
    expect(src).toContain('key={clip.replay.at}');
  });
  it('renders the toggle in Ink with a Lime active pill, and opens on 3D for a ?view=3d deep link', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { ClipWorkspace } = require('@/components/replay/ClipWorkspace');
    const html = renderToStaticMarkup(createElement(ClipWorkspace, { initialView: '3d', poseOnly: false, initialTab: 'pose' }));
    expect(html).toMatch(/aria-selected="true"[^>]*>3D</);
    expect(html).toContain('background:#C6FF1A');
    expect(html).toContain('background:#ffffff');
    expect(html).toContain('color:#0A1024');
    expect(html).not.toContain('#FBBF24');
  });
  it('turns the old /analyse/replay address into the 3D view of the result page', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { redirect } = require('next/navigation');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('@/app/analyse/replay/page').default();
    expect(redirect).toHaveBeenCalledWith('/analyse?view=3d');
  });
});
