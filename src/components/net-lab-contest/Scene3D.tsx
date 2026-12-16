'use client';

// The one 3D picture used everywhere in Net Lab: the Hawk-Eye review, the shot replay, the field setter and the no-ball close-up.
// It loads the scene lazily (three.js stays out of the main bundle), shows a same-size pre-rendered still of the same scene while it
// loads, and on devices that cannot run it well keeps the still and draws the data over it. It never falls back to a flat drawing.
// Reduced motion shows the final frame. Pixel ratio is capped at 2 inside the scene.

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { BOUNDARY_RADIUS } from '@/lib/net-lab/contest/constants';
import { clampToGround } from '@/lib/net-lab/contest/presets';
import { pickTier, type Tier } from '@/lib/net-lab/contest/scene/tier';
import type { BallCall, Field } from '@/lib/net-lab/contest/types';
import type { Label, Runtime, SceneMode, SeqState, ShotLine } from './scene3d/runtime';
import { groundHit, project } from '@/lib/net-lab/contest/scene/camera';
import { toWorld, fromWorld } from '@/lib/net-lab/contest/scene/frame';
import type { BodyMotion } from '@/lib/net-lab/contest/body';
import { StillOverlay, peopleScaleFor, stillCamFor, stillScale } from './scene3d/StillOverlay';

export const SCENE_ASPECT: Record<SceneMode, number> = { drs: 1.5, ground: 4 / 3, setter: 4 / 3, crease: 1 };
export const stillSrc = (mode: SceneMode, topDown?: boolean) => `/net-lab/stills/${mode === 'setter' && topDown ? 'setter-top' : mode}.jpg`;

let cached: Tier | null = null;
/** Which picture this device gets. `?nl3d=full|lite|still` forces one (tests, screenshots, support). */
export function detectTier(): Tier {
  if (typeof window === 'undefined') return 'full';
  const forced = new URLSearchParams(window.location.search).get('nl3d');
  if (forced === 'full' || forced === 'lite' || forced === 'still') return forced;
  if (cached) return cached;
  let webgl2 = false, software = false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    webgl2 = !!gl;
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    const name = ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    software = /swiftshader|llvmpipe|software|basic render/i.test(name);
  } catch { webgl2 = false; }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  cached = pickTier({ webgl2, software, memoryGb: nav.deviceMemory, cores: nav.hardwareConcurrency, reducedData: !!nav.connection?.saveData });
  return cached;
}

/** `?nl3dt=2.1` freezes every scene at that second (screenshots and tests). */
function forcedSeek(): number | undefined {
  if (typeof window === 'undefined') return undefined;
  const v = new URLSearchParams(window.location.search).get('nl3dt');
  return v != null && Number.isFinite(Number(v)) ? Number(v) : undefined;
}

type Props = {
  mode: SceneMode; label: string;
  field?: Field | null; shots?: ShotLine[]; single?: boolean; highlightId?: string; labels?: boolean;
  call?: Pick<BallCall, 'outcome' | 'review' | 'evidence'> | null; wide?: { off: number; leg: number };
  marginM?: number | null; boundary?: number; topDown?: boolean;
  /** The batter's hand. A left-hander is the right-hander's picture mirrored (the scene, the labels and the touch points all flip together). */
  hand?: 'RHB' | 'LHB';
  /** GVHMR body motion for the batter in an LBW review. Only ever passed for people on the allow-list; when absent or unusable the pose-based batter plays. */
  body?: BodyMotion | null;
  /** The batter plays this ball's own motion. With no body the batter is held in the stance, never put through the stock pose-based swing. */
  ownMotion?: boolean;
  camera?: 'behind' | 'side-on';
  onFieldMove?: (id: string, x: number, y: number) => void;
  /** Frozen moment in seconds (tests, screenshots). */
  seek?: number;
  /** Private clip frame for the no-ball view. Stays in the browser; never uploaded or stored. */
  frameSrc?: string | null;
  className?: string;
};

const VERDICT = { out: '#D0112B', 'umpires-call': '#F0E2BE', 'not-out': '#C6FF1A' } as const;
const zoneWord = (z: string) => z.replace('-', ' ');

export function Scene3D(props: Props) {
  const { mode, label, field, shots, single, highlightId, labels, call, wide, marginM, topDown, onFieldMove, frameSrc, className, hand, body, ownMotion, camera } = props;
  const flip = hand === 'LHB';
  const mx = (x: number) => (flip ? 1 - x : x);
  const seek = props.seek ?? forcedSeek();
  const boundary = props.boundary ?? BOUNDARY_RADIUS;
  const host = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const rt = useRef<Runtime | null>(null);
  const detected = useSyncExternalStore<Tier | null>(() => () => {}, detectTier, () => null);
  const [lost, setLost] = useState(false);
  const tier: Tier | null = lost ? 'still' : detected;
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<SeqState | null>(null);
  const [tags, setTags] = useState<Label[]>([]);
  const reduced = useSyncExternalStore(
    (cb) => { const mq = window.matchMedia('(prefers-reduced-motion: reduce)'); mq.addEventListener('change', cb); return () => mq.removeEventListener('change', cb); },
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches, () => false);
  const moveRef = useRef(onFieldMove);
  const aspect = SCENE_ASPECT[mode];

  const live = tier && tier !== 'still' ? tier : null;
  const runtimeProps = useMemo(() => ({ mode, tier: (live ?? 'full') as 'full' | 'lite', boundary, field, shots, single, highlightId, labels, call, wide, marginM, topDown, seek, reduced, body, hand, ownMotion, camera }),
    [mode, live, boundary, field, shots, single, highlightId, labels, call, wide, marginM, topDown, seek, reduced, body, hand, ownMotion, camera]);
  const latest = useRef(runtimeProps);
  useEffect(() => { latest.current = runtimeProps; moveRef.current = onFieldMove; });

  // Start (and stop) the live scene when the device allows it.
  useEffect(() => {
    if (!live || !host.current || !canvas.current) return;
    let dead = false;
    void import('./scene3d/runtime').then(({ createRuntime }) => {
      if (dead || !host.current || !canvas.current) return;
      const r = createRuntime(host.current, canvas.current, latest.current, {
        onReady: () => setReady(true), onState: setState, onLabels: setTags,
        onLost: () => { setReady(false); setLost(true); },
      });
      if (!r) { setLost(true); return; }
      rt.current = r;
    }).catch(() => setLost(true));
    return () => { dead = true; rt.current?.dispose(); rt.current = null; setReady(false); };
  }, [live, mode]);

  // Push every data change into the running scene.
  useEffect(() => { rt.current?.update(runtimeProps); }, [runtimeProps]);

  // Dragging a fielder: the same pinhole maths as the picture, so what you touch is what moves.
  const norm = (e: React.PointerEvent) => { const r = host.current!.getBoundingClientRect(); return [mx((e.clientX - r.left) / r.width), (e.clientY - r.top) / r.height] as const; };
  const held = useRef(false);
  const down = (e: React.PointerEvent) => {
    if (mode !== 'setter') return;
    const [nx, ny] = norm(e);
    if (tier === 'still') {
      const cam = stillCamFor(mode, aspect, boundary, topDown), r = host.current!.getBoundingClientRect();
      let best: { id: string; d: number; x: number; y: number } | null = null;
      for (const f of field?.fielders ?? []) {
        const k = stillScale(boundary), sp = project(cam, toWorld(f.x * k, f.y * k, 0.45 * peopleScaleFor(mode))); if (!sp) continue;
        const d = Math.hypot((sp.x - nx) * r.width, (sp.y - ny) * r.height); if (d < 34 && (!best || d < best.d)) best = { id: f.id, d, x: f.x, y: f.y };
      }
      if (best) { const g = groundHit(cam, nx, ny, 0), gg = g ? fromWorld(g).map((v) => v / stillScale(boundary)) : [best.x, best.y, 0]; stillHeld.current = { id: best.id, dx: best.x - gg[0], dy: best.y - gg[1] }; (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); e.preventDefault(); }
      return;
    }
    if (rt.current?.grab(nx, ny)) { held.current = true; (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); e.preventDefault(); }
  };
  const stillHeld = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const moveP = (e: React.PointerEvent) => {
    if (stillHeld.current) {
      const g = groundHit(stillCamFor(mode, aspect, boundary, topDown), ...norm(e), 0);
      if (g) { const gg = fromWorld(g).map((v) => v / stillScale(boundary)), c = clampToGround(gg[0] + stillHeld.current.dx, gg[1] + stillHeld.current.dy, boundary - 1.5); moveRef.current?.(stillHeld.current.id, c.x, c.y); }
      return;
    }
    if (!held.current || !rt.current) return;
    const [nx, ny] = norm(e); const d = rt.current.drag(nx, ny);
    if (d) { const c = clampToGround(d.x, d.y, boundary - 1.5); moveRef.current?.(d.id, c.x, c.y); }
  };
  const up = () => { stillHeld.current = null; if (held.current) { held.current = false; rt.current?.drop(); } };

  const showStill = tier === 'still' || !ready;
  const rv = call?.review;
  const banner = (() => {
    if (!rv || !state || mode !== 'drs') return null;
    if (state.shot === 'behind' && state.pitching) return { k: 'Pitching', v: zoneWord(rv.pitching.zone), c: VERDICT[rv.pitching.verdict] };
    if (state.shot === 'side' && state.impact) return { k: 'Impact', v: zoneWord(rv.impact.zone), c: VERDICT[rv.impact.verdict] };
    if (state.shot === 'stumps' && state.wicket) return { k: 'Wickets', v: rv.wicket.verdict === 'umpires-call' ? "Umpire's call" : rv.wicket.verdict === 'out' ? 'Hitting' : 'Missing', c: VERDICT[rv.wicket.verdict] };
    return null;
  })();
  const playing = mode === 'drs' && state && !state.done && seek == null && !reduced && ready;

  const keyMove = useCallback((id: string, dx: number, dy: number) => {
    const f = field?.fielders.find((q) => q.id === id); if (!f) return;
    const c = clampToGround(f.x + dx, f.y + dy, boundary - 1.5); moveRef.current?.(id, c.x, c.y);
  }, [field, boundary]);

  return (
    <div className={className}>
      <div ref={host} role="img" aria-label={label}
        className="relative w-full select-none overflow-hidden rounded-2xl bg-[#0A1024]"
        style={{ aspectRatio: String(aspect), touchAction: mode === 'setter' ? 'none' : undefined, cursor: mode === 'setter' ? 'grab' : undefined }}
        onPointerDown={down} onPointerMove={moveP} onPointerUp={up} onPointerCancel={up}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={stillSrc(mode, topDown)} alt="" width={1000} height={Math.round(1000 / aspect)} draggable={false}
          className="absolute inset-0 h-full w-full object-cover" style={{ opacity: showStill ? 1 : 0, transition: 'opacity 160ms linear', transform: flip ? 'scaleX(-1)' : undefined }} />
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" style={{ opacity: ready && tier !== 'still' ? 1 : 0, transition: 'opacity 160ms linear', transform: flip ? 'scaleX(-1)' : undefined }} />
        {tier === 'still' && <StillOverlay hand={hand} mode={mode} aspect={aspect} boundary={boundary} field={field} shots={shots} call={call} marginM={marginM} topDown={topDown} highlightId={highlightId} labels={labels} />}
        {mode === 'crease' && frameSrc && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={frameSrc} alt="The front foot, from your clip" className="absolute bottom-2 right-2 w-[34%] rounded-xl ring-1 ring-white/40" />
        )}
        {(labels || mode === 'drs') && tier !== 'still' && tags.filter((t) => t.on).map((t) => (
          <span key={t.id} className={`pointer-events-none absolute -translate-x-1/2 whitespace-nowrap font-semibold text-white [text-shadow:0_0_3px_#0A1024,0_0_3px_#0A1024] ${t.id === 'impact' ? 'rounded-full bg-[#0A1024]/80 px-2.5 py-1 text-[11px] ring-1 ring-white/20' : 'text-[10px]'}`}
            style={{ left: `${mx(t.x) * 100}%`, top: `${t.y * 100}%`, marginTop: 6 }}>{t.text}</span>
        ))}
        {banner && (
          <div aria-hidden className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full bg-[#0A1024]/85 px-3 py-1.5 text-sm text-white ring-1 ring-white/15">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: banner.c }} />
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A4ACC6]">{banner.k}</span>
            <span className="font-extrabold capitalize">{banner.v}</span>
          </div>
        )}
        {mode === 'drs' && ready && tier !== 'still' && (
          <div className="absolute bottom-2 right-2 flex gap-2">
            {playing
              ? <button type="button" onClick={() => rt.current?.skip()} className="min-h-[44px] rounded-full bg-[#0A1024]/85 px-4 text-sm font-bold text-white ring-1 ring-white/20">Skip</button>
              : <button type="button" onClick={() => rt.current?.replay()} className="min-h-[44px] rounded-full bg-[#0A1024]/85 px-4 text-sm font-bold text-white ring-1 ring-white/20">Replay</button>}
          </div>
        )}
      </div>
      {mode === 'setter' && field && onFieldMove && (
        <ul className="sr-only" aria-label="Fielders. Focus one and use the arrow keys to move it one metre, Shift for five.">
          {field.fielders.map((f) => (
            <li key={f.id}>
              <button type="button" aria-label={`${f.label ?? f.id}. Arrow keys move it.`}
                onFocus={() => rt.current?.update({ activeId: f.id })} onBlur={() => rt.current?.update({ activeId: null })}
                onKeyDown={(e) => {
                  const k = e.shiftKey ? 5 : 1;
                  const d = e.key === 'ArrowUp' ? [0, k] : e.key === 'ArrowDown' ? [0, -k] : e.key === 'ArrowLeft' ? [-k, 0] : e.key === 'ArrowRight' ? [k, 0] : null;
                  if (d) { e.preventDefault(); keyMove(f.id, d[0], d[1]); }
                }}>{f.label ?? f.id}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
