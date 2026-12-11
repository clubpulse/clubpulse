'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Box, Columns2, Eye, EyeOff, Info, Pause, Play, SkipForward, TrendingUp, Video } from 'lucide-react';
import { MODEL_IDS, type AssetsResponse, type AssetUrls, type Catalog, type CatalogClip, type ModelId } from '@/lib/research-lab/assets';
import { clampFrame, decodeFrame, drawOrder, keyFrameList, projectFrame, projectionFor, type Manifest, type ModelData } from '@/lib/research-lab/mesh';
import BeforeAfter from './BeforeAfter';

type Index = { credit?: string; mark?: string; notes?: string | string[]; video?: { path?: string } };
type Info = { mark?: string; credit?: string } | null;

// The mark is never absent: this is the wording the research rules require if a clip's own index.json lacks one.
const DEFAULT_MARK = 'PRIVATE. Research only for Ishwar Suresh and Harinarayanan J. Not for publication.';

const NAVY = '#04091A', SKY = '#60A5FA', GOLD = '#EFC84A';
const COLOUR: Record<ModelId, string> = { gvhmr: SKY, anny: GOLD };
const NAME: Record<ModelId, string> = { gvhmr: 'GVHMR', anny: 'Anny' };
const REFRESH_MS = 480_000; // signed links last 600 s: ask for new ones well before that
const PANEL: React.CSSProperties = { background: '#0B1330', border: '1px solid #1E2A52', borderRadius: 12 };

type ViewMode = 'both' | '2d' | '3d';
type ScreenTab = 'watch' | 'compare';

const VIEW_MODES: { id: ViewMode; label: string; Icon: typeof Box }[] = [
  { id: 'both', label: 'Both', Icon: Columns2 },
  { id: '2d', label: '2D', Icon: Video },
  { id: '3d', label: '3D', Icon: Box },
];
const SCREEN_TABS: { id: ScreenTab; label: string; Icon: typeof Box }[] = [
  { id: 'watch', label: 'Watch', Icon: Play },
  { id: 'compare', label: 'Before vs Now', Icon: TrendingUp },
];

function segStyle(on: boolean): React.CSSProperties {
  return {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '8px 14px', borderRadius: 999,
    border: `1px solid ${on ? GOLD : '#1E2A52'}`,
    background: on ? '#1B2447' : 'transparent',
    color: on ? GOLD : '#CBD5E1',
    cursor: 'pointer', fontSize: 14, fontWeight: 600,
  };
}

/** Keeps a single panel from growing taller than the screen, using the clip's own picture size. */
function frameStyle(w: number, h: number): React.CSSProperties {
  return {
    ...PANEL, position: 'relative', overflow: 'hidden', aspectRatio: `${w} / ${h}`,
    width: `min(100%, calc(70vh * ${w} / ${h}))`, maxWidth: '100%', minWidth: 0,
  };
}

function PanelTag({ children }: { children: string }) {
  return (
    <span style={{
      position: 'absolute', top: 10, left: 10, zIndex: 2, pointerEvents: 'none',
      background: '#04091Acc', color: GOLD, border: '1px solid #EFC84A73',
      borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 700, letterSpacing: 0.4,
    }}>{children}</span>
  );
}

function ScreenTabs({ tab, onTab }: { tab: ScreenTab; onTab: (tab: ScreenTab) => void }) {
  return (
    <div role="tablist" aria-label="Research screen" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {SCREEN_TABS.map(({ id, label, Icon }) => {
        const on = tab === id;
        return (
          <button
            key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={on} aria-controls={`panel-${id}`}
            onClick={() => onTab(id)}
            style={{ ...segStyle(on), padding: '10px 16px', fontSize: 15, fontFamily: 'var(--font-syne)' }}
          >
            <span className={on ? 'gl gl-float' : 'gl'} style={{ display: 'inline-flex' }}>
              <Icon size={18} color={id === 'compare' ? GOLD : 'currentColor'} aria-hidden />
            </span>
            {label}
          </button>
        );
      })}
    </div>
  );
}

function ViewBar({ view, onView, outline, onOutline, canOutline }: {
  view: ViewMode; onView: (view: ViewMode) => void; outline: boolean; onOutline: (on: boolean) => void; canOutline: boolean;
}) {
  const showOutline = canOutline && view !== '3d';
  return (
    <div style={{ ...PANEL, padding: 12, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
      <div role="group" aria-label="Show" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <span style={{ color: '#94A3B8', fontSize: 13 }}>Show</span>
        {VIEW_MODES.map(({ id, label, Icon }) => {
          const on = view === id;
          return (
            <button key={id} type="button" aria-pressed={on} onClick={() => onView(id)} style={segStyle(on)}>
              <span className={on ? 'gl gl-float' : 'gl'} style={{ display: 'inline-flex' }}>
                <Icon size={16} aria-hidden />
              </span>
              {label}
            </button>
          );
        })}
      </div>
      {showOutline ? (
        <div role="group" aria-label="2D outline on the video" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span style={{ color: '#94A3B8', fontSize: 13 }}>2D outline</span>
          <button type="button" aria-pressed={outline} onClick={() => onOutline(true)} style={segStyle(outline)}>
            <span className={outline ? 'gl gl-float' : 'gl'} style={{ display: 'inline-flex' }}><Eye size={15} aria-hidden /></span>
            On
          </button>
          <button type="button" aria-pressed={!outline} onClick={() => onOutline(false)} style={segStyle(!outline)}>
            <span className={!outline ? 'gl gl-float' : 'gl'} style={{ display: 'inline-flex' }}><EyeOff size={15} aria-hidden /></span>
            Off
          </button>
        </div>
      ) : null}
    </div>
  );
}

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error(`Could not load (${r.status})`);
  return r.json() as Promise<T>;
}
async function getBuf(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error(`Could not load (${r.status})`);
  return r.arrayBuffer();
}

function Body({ data, manifest, frameRef, colour }: { data: ModelData; manifest: Manifest; frameRef: React.RefObject<number>; colour: string }) {
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(manifest.vertexCount * 3), 3);
    pos.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', pos);
    g.setIndex(new THREE.BufferAttribute(data.faces, 1));
    return g;
  }, [data, manifest.vertexCount]);
  const last = useRef(-1);
  useFrame(() => {
    const f = frameRef.current;
    if (f === last.current) return;
    last.current = f;
    const pos = geom.getAttribute('position') as THREE.BufferAttribute;
    decodeFrame(data, manifest, f, pos.array as Float32Array);
    pos.needsUpdate = true;
    geom.computeVertexNormals();
  });
  useEffect(() => () => geom.dispose(), [geom]);
  return (
    <mesh geometry={geom} frustumCulled={false}>
      <meshStandardMaterial color={colour} roughness={0.55} side={THREE.DoubleSide} />
    </mesh>
  );
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const rank = (list: string[], v: string) => { const i = list.indexOf(v); return i < 0 ? list.length : i; };
const viewTag = (c: CatalogClip) => `${cap(c.view)}${c.viewNote ? `, ${c.viewNote}` : ''}`;

/** Bowling before batting, front-on before side-on, then the catalog's own order. */
function groupClips(clips: CatalogClip[]) {
  const disciplines = [...new Set(clips.map((c) => c.discipline))].sort((a, b) => rank(['bowling', 'batting'], a) - rank(['bowling', 'batting'], b) || a.localeCompare(b));
  return disciplines.map((d) => {
    const inD = clips.filter((c) => c.discipline === d);
    const views = [...new Set(inD.map((c) => c.view))].sort((a, b) => rank(['front-on', 'side-on'], a) - rank(['front-on', 'side-on'], b) || a.localeCompare(b));
    return { discipline: d, views: views.map((v) => ({ view: v, clips: inD.filter((c) => c.view === v).sort((a, b) => a.order - b.order) })) };
  });
}

export default function ThreeDLab() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [clipId, setClipId] = useState<string | null>(null);
  const [info, setInfo] = useState<Info>(null);
  const [tab, setTab] = useState<ScreenTab>('watch');
  const [view, setView] = useState<ViewMode>('both');

  useEffect(() => {
    let dead = false;
    getJson<Catalog>('/api/lab/3d/catalog').then((c) => {
      if (dead) return;
      const groups = groupClips(c.clips);
      const wanted = new URLSearchParams(window.location.search).get('clip');
      const firstBowlingFront = groups.find((g) => g.discipline === 'bowling')?.views.find((v) => v.view === 'front-on')?.clips[0];
      const start = c.clips.find((x) => x.id === wanted) ?? firstBowlingFront ?? groups[0]?.views[0]?.clips[0];
      setCatalog(c); setClipId(start?.id ?? null);
    }).catch((e) => { if (!dead) setError(e instanceof Error ? e.message : 'Could not load'); });
    return () => { dead = true; };
  }, []);

  const groups = useMemo(() => (catalog ? groupClips(catalog.clips) : []), [catalog]);
  const clip = catalog?.clips.find((c) => c.id === clipId) ?? null;
  const pick = (id: string) => {
    setClipId(id); setInfo(null);
    window.history.replaceState(null, '', `?clip=${encodeURIComponent(id)}`);
  };
  const onInfo = useCallback((i: Info) => setInfo(i), []);

  const mark = info?.mark ?? catalog?.mark ?? DEFAULT_MARK;
  const credit = info ? (info.credit ?? 'Credit missing') : '';
  const showWatch = tab === 'watch';
  const chip = (on: boolean): React.CSSProperties => ({ textAlign: 'left', padding: '6px 12px', borderRadius: 10, border: `1px solid ${on ? GOLD : '#1E2A52'}`, background: on ? '#1B2447' : 'transparent', color: on ? GOLD : '#CBD5E1', cursor: 'pointer', fontSize: 14, lineHeight: 1.25 });

  return (
    <Shell credit={credit} mark={mark}>
      <header style={{ maxWidth: 1200, margin: '0 auto', padding: '20px 16px 8px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Box className="gl gl-float" size={22} color={SKY} aria-hidden />
        <h1 style={{ fontFamily: 'var(--font-syne)', fontSize: 24, margin: 0 }}>3D research</h1>
      </header>
      <main style={{ maxWidth: 1200, margin: '0 auto', padding: '8px 16px 80px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <ScreenTabs tab={tab} onTab={setTab} />
        <div role="tabpanel" id="panel-watch" aria-labelledby="tab-watch" inert={!showWatch} style={{ display: showWatch ? 'flex' : 'none', flexDirection: 'column', gap: 16 }}>
          {error ? <p style={{ color: '#F87171', padding: 24 }}>{error}</p> : null}
          {!error && (!catalog || !clip) ? (
            <>
              <div style={{ ...PANEL, height: 360 }} />
              <p style={{ textAlign: 'center', color: '#CBD5E1' }}>Loading private research data</p>
            </>
          ) : null}
          {!error && catalog && clip ? (
            <>
              <nav aria-label="Clips" style={{ ...PANEL, padding: 16, display: 'grid', gap: 14 }}>
                {groups.map((g) => (
                  <div key={g.discipline} style={{ display: 'grid', gap: 8 }}>
                    <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: 16, margin: 0, color: GOLD }}>{cap(g.discipline)}</h2>
                    {g.views.map((v) => (
                      <div key={v.view} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                        <span style={{ width: 70, color: '#94A3B8', fontSize: 12 }}>{cap(v.view)}</span>
                        {v.clips.map((c) => (
                          <button key={c.id} type="button" style={chip(c.id === clip.id)} onClick={() => pick(c.id)} aria-pressed={c.id === clip.id}>
                            <span style={{ display: 'block' }}>{c.player}</span>
                            <span style={{ display: 'block', fontSize: 11, color: '#94A3B8' }}>{viewTag(c)}</span>
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                ))}
              </nav>
              <div>
                <div style={{ fontFamily: 'var(--font-syne)', fontSize: 20 }}>{clip.title}</div>
                <div style={{ color: '#94A3B8', fontSize: 14 }}>{clip.player} · {cap(clip.discipline)} · {viewTag(clip)}</div>
              </div>
              <ClipView key={clip.id} clip={clip} onInfo={onInfo} view={view} onView={setView} />
            </>
          ) : null}
        </div>
        <div role="tabpanel" id="panel-compare" aria-labelledby="tab-compare" inert={tab !== 'compare'} style={{ display: tab === 'compare' ? 'block' : 'none' }}>
          <BeforeAfter />
        </div>
      </main>
    </Shell>
  );
}

function ClipView({ clip, onInfo, view, onView }: { clip: CatalogClip; onInfo: (i: Info) => void; view: ViewMode; onView: (view: ViewMode) => void }) {
  const models = clip.models.filter((m) => MODEL_IDS.includes(m)); // only what the catalog lists
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState<Index | null>(null);
  const [manifests, setManifests] = useState<Partial<Record<ModelId, Manifest>>>({});
  const [meshes, setMeshes] = useState<Partial<Record<ModelId, ModelData>>>({});
  const [model, setModel] = useState<ModelId | null>(models.includes('gvhmr') ? 'gvhmr' : (models[0] ?? null));
  const [overlay, setOverlay] = useState(true);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const [vsize, setVsize] = useState<{ w: number; h: number } | null>(null);
  const [boxPx, setBoxPx] = useState({ w: 0, h: 0 });
  const show2d = view !== '3d';
  const show3d = view !== '2d';

  const urlsRef = useRef<AssetUrls | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef(0);
  const loading = useRef<Set<ModelId>>(new Set());

  const refreshUrls = useCallback(async () => {
    const res = await getJson<AssetsResponse>(`/api/lab/3d/assets?clip=${encodeURIComponent(clip.id)}`);
    urlsRef.current = res.urls;
    return res.urls;
  }, [clip.id]);

  // Links, index, and the manifests of the models the catalog lists.
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const urls = await refreshUrls();
        const [idx, ...ms] = await Promise.all([getJson<Index>(urls.index), ...models.map((m) => getJson<Manifest>(urls[m]!.manifest))]);
        if (dead) return;
        const found: Partial<Record<ModelId, Manifest>> = {};
        models.forEach((m, i) => { found[m] = ms[i]; });
        setIndex(idx); setManifests(found); setClipUrl(urls.clip);
        onInfo({ mark: idx.mark, credit: idx.credit });
      } catch (e) { if (!dead) setError(e instanceof Error ? e.message : 'Could not load'); }
    })();
    const t = setInterval(() => { refreshUrls().catch(() => undefined); }, REFRESH_MS);
    return () => { dead = true; clearInterval(t); onInfo(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshUrls, onInfo]);

  // Mesh files load once per model, the first time it is shown.
  useEffect(() => {
    if (!model || !manifests[model] || meshes[model] || loading.current.has(model)) return;
    loading.current.add(model);
    (async () => {
      try {
        const urls = urlsRef.current ?? (await refreshUrls());
        const u = urls[model];
        if (!u) throw new Error('Model files missing');
        const [v, f] = await Promise.all([getBuf(u.verts), getBuf(u.faces)]);
        setMeshes((m) => ({ ...m, [model]: { verts: new Int16Array(v), faces: new Uint16Array(f) } }));
      } catch (e) { setError(e instanceof Error ? e.message : 'Could not load'); }
      finally { loading.current.delete(model); }
    })();
  }, [model, manifests, meshes, refreshUrls]);

  const manifest = model ? manifests[model] : undefined;
  const ref = manifest ?? Object.values(manifests)[0];
  // Timing comes from a manifest, or from the catalog for a clip with no 3D. Never a guess.
  const timing = ref ? { fps: ref.fps, frames: ref.frames } : (clip.fps && clip.frames ? { fps: clip.fps, frames: clip.frames } : null);
  const fps = timing?.fps ?? 0, frames = timing?.frames ?? 0;
  const eventLabel = ref?.eventLabel ?? clip.eventLabel ?? 'Release';

  // The video is the clock.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !clipUrl) return;
    const set = (t: number) => {
      if (!fps) return;
      const f = clampFrame(t * fps, frames);
      if (f !== frameRef.current) { frameRef.current = f; setFrame(f); }
    };
    type RVFC = (cb: (now: number, meta: { mediaTime: number }) => void) => number;
    const rvfc = (v as unknown as { requestVideoFrameCallback?: RVFC }).requestVideoFrameCallback?.bind(v);
    let stop = false, raf = 0;
    const loop = () => { if (stop) return; set(v.currentTime); raf = requestAnimationFrame(loop); };
    const vloop = () => { if (stop) return; rvfc!((_n, meta) => { set(meta.mediaTime); vloop(); }); };
    if (rvfc) vloop(); else loop();
    const onSeek = () => set(v.currentTime);
    const onPlay = () => setPlaying(true), onPause = () => setPlaying(false);
    const onMeta = () => setVsize({ w: v.videoWidth, h: v.videoHeight });
    const onError = async () => { // a link ran out: get new ones and carry on from the same place
      try { const at = v.currentTime; const u = await refreshUrls(); v.src = u.clip; v.currentTime = at; } catch { /* leave the error state */ }
    };
    v.addEventListener('seeked', onSeek); v.addEventListener('timeupdate', onSeek); v.addEventListener('loadedmetadata', onMeta);
    v.addEventListener('play', onPlay); v.addEventListener('pause', onPause); v.addEventListener('error', onError);
    if (v.videoWidth) onMeta();
    return () => {
      stop = true; cancelAnimationFrame(raf);
      v.removeEventListener('seeked', onSeek); v.removeEventListener('timeupdate', onSeek); v.removeEventListener('loadedmetadata', onMeta);
      v.removeEventListener('play', onPlay); v.removeEventListener('pause', onPause); v.removeEventListener('error', onError);
    };
  }, [clipUrl, fps, frames, refreshUrls]);

  useEffect(() => { if (videoRef.current) videoRef.current.playbackRate = rate; }, [rate, clipUrl]);

  // Redraw the outline when the video box changes size (Both, 2D, or a window resize).
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const w = box.clientWidth, h = box.clientHeight;
      setBoxPx((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [clipUrl, view]);

  const seek = (f: number) => { const v = videoRef.current; if (!v || !fps) return; const c = clampFrame(f, frames); v.currentTime = c / fps; frameRef.current = c; setFrame(c); };
  const toggle = () => { const v = videoRef.current; if (!v) return; if (v.paused) void v.play(); else v.pause(); };
  const jumpEvent = () => { if (!ref) return; videoRef.current?.pause(); seek(ref.keyFrames.release); };

  // 2D overlay, drawn for the current frame in the manifest's own video size.
  const scratch = useRef<{ xyz: Float32Array; u: Float32Array; v: Float32Array; w: Float32Array } | null>(null);
  useEffect(() => {
    const cv = overlayRef.current, box = boxRef.current;
    if (!cv || !box) return;
    const data = model ? meshes[model] : undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = box.clientWidth, H = box.clientHeight;
    if (W < 2 || H < 2) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!overlay || !manifest || !data || !model) return;
    const n = manifest.vertexCount;
    if (!scratch.current || scratch.current.u.length !== n) scratch.current = { xyz: new Float32Array(n * 3), u: new Float32Array(n), v: new Float32Array(n), w: new Float32Array(n) };
    const s = scratch.current;
    decodeFrame(data, manifest, frame, s.xyz);
    projectFrame(s.xyz, projectionFor(manifest, frame), s.u, s.v, s.w);
    const order = drawOrder(data.faces, s.w, model === 'gvhmr');
    const sx = cv.width / manifest.video.width, sy = cv.height / manifest.video.height;
    ctx.fillStyle = COLOUR[model]; ctx.globalAlpha = 0.35;
    const F = data.faces;
    for (let start = 0; start < order.length; start += 256) {
      ctx.beginPath();
      for (let k = start; k < Math.min(order.length, start + 256); k++) {
        const t = order[k] * 3, a = F[t], b = F[t + 1], c = F[t + 2];
        ctx.moveTo(s.u[a] * sx, s.v[a] * sy); ctx.lineTo(s.u[b] * sx, s.v[b] * sy); ctx.lineTo(s.u[c] * sx, s.v[c] * sy); ctx.closePath();
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, [frame, overlay, model, meshes, manifest, show2d, boxPx.w, boxPx.h]);

  const bounds = useMemo(() => {
    const d = model ? meshes[model] : undefined;
    if (!d || !manifest) return null;
    const xyz = decodeFrame(d, manifest, 0, new Float32Array(manifest.vertexCount * 3));
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < xyz.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], xyz[i + k]); hi[k] = Math.max(hi[k], xyz[i + k]); }
    return { centre: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2] as [number, number, number], floor: lo[2] };
  }, [meshes, model, manifest]);

  const keys = useMemo(() => (ref ? keyFrameList(ref) : []), [ref]);

  const bar = <ViewBar view={view} onView={onView} outline={overlay} onOutline={setOverlay} canOutline={models.length > 0} />;
  if (error) return <>{bar}<p style={{ color: '#F87171', padding: 24 }}>{error}</p></>;
  // Loading panel until the index, the video link and (when the clip has 3D) a manifest are in.
  if (!index || !clipUrl || (models.length > 0 && !ref)) return <>{bar}<div style={{ ...PANEL, height: 360 }} /><p style={{ textAlign: 'center', color: '#CBD5E1' }}>Loading private research data</p></>;

  // Manifest size when the clip has 3D. Otherwise the video's own size, once it has loaded.
  const size = ref?.video ?? (vsize ? { width: vsize.w, height: vsize.h } : { width: 16, height: 9 });
  const m = manifest && manifest.metrics[Math.min(frame, manifest.metrics.length - 1)];
  const label = eventLabel.toLowerCase();
  const btn = (on: boolean): React.CSSProperties => ({ padding: '6px 12px', borderRadius: 8, border: `1px solid ${on ? GOLD : '#1E2A52'}`, background: on ? '#1B2447' : 'transparent', color: on ? GOLD : '#CBD5E1', cursor: 'pointer', fontSize: 14 });
  const notes = index.notes ? (Array.isArray(index.notes) ? index.notes : [index.notes]) : [];

  return (
    <>
      {bar}
      <p style={{ margin: 0, color: '#94A3B8', fontSize: 13 }}>Credit: {index.credit ?? 'Credit missing'}</p>
      {models.length === 0 && view === '2d' ? (
        <p style={{ color: '#94A3B8', margin: 0, display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className="gl gl-float" style={{ display: 'inline-flex' }}><Info size={18} aria-hidden /></span>
          3D did not run on this clip
        </p>
      ) : null}
      <div style={{ display: 'grid', position: 'relative', gap: 16, width: '100%', alignItems: 'start', justifyItems: 'center', gridTemplateColumns: show2d && show3d ? 'repeat(auto-fit, minmax(280px, 1fr))' : '1fr' }}>
        {/* In 3D-only mode the video stays on screen, invisible, so it can keep time for the body. */}
        <div
          ref={boxRef}
          aria-hidden={show2d ? undefined : true}
          style={show2d ? frameStyle(size.width, size.height) : { position: 'absolute', inset: 0, zIndex: 0, opacity: 0, pointerEvents: 'none', overflow: 'hidden' }}
        >
          <video ref={videoRef} src={clipUrl} playsInline muted loop crossOrigin="anonymous" preload="auto" controlsList="nodownload noremoteplayback" disablePictureInPicture
            onContextMenu={(e) => e.preventDefault()} style={{ width: '100%', height: '100%', display: 'block', background: '#000' }} />
          {show2d && models.length > 0 ? <canvas ref={overlayRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} /> : null}
          {show2d ? <PanelTag>2D</PanelTag> : null}
        </div>
        {show3d ? (
          <div style={{ ...frameStyle(size.width, size.height), display: 'grid', placeItems: 'center', position: 'relative', zIndex: 1 }}>
            <PanelTag>3D</PanelTag>
            {models.length === 0 ? (
              <p style={{ color: '#94A3B8', padding: 24, margin: 0, display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className="gl gl-float" style={{ display: 'inline-flex' }}><Info size={18} aria-hidden /></span>
                3D did not run on this clip
              </p>
            ) : bounds && model && meshes[model] ? (
              <Canvas key={model} style={{ width: '100%', height: '100%' }} camera={{ up: [0, 0, 1], position: [bounds.centre[0] + 2.6, bounds.centre[1] - 3.2, bounds.centre[2] + 1.2], fov: 40 }}>
                <color attach="background" args={[NAVY]} />
                <ambientLight intensity={0.7} />
                <directionalLight position={[3, -4, 6]} intensity={1.6} />
                <Body data={meshes[model]!} manifest={manifest!} frameRef={frameRef} colour={COLOUR[model]} />
                <mesh position={[bounds.centre[0], bounds.centre[1], bounds.floor - 0.002]}>
                  <planeGeometry args={[8, 8]} />
                  <meshStandardMaterial color="#0B1330" roughness={1} />
                </mesh>
                <gridHelper args={[8, 16, '#1E2A52', '#16204A']} rotation={[Math.PI / 2, 0, 0]} position={[bounds.centre[0], bounds.centre[1], bounds.floor]} />
                <OrbitControls makeDefault target={bounds.centre} enableDamping />
              </Canvas>
            ) : <p style={{ color: '#CBD5E1', padding: 24 }}>Loading {model ? NAME[model] : ''} mesh</p>}
          </div>
        ) : null}
      </div>

      <section style={{ ...PANEL, padding: 16, display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <button style={btn(playing)} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? <Pause size={16} className="gl" aria-hidden /> : <Play size={16} className="gl gl-beat" aria-hidden />}
          </button>
          {[0.25, 0.5, 1].map((r) => <button key={r} style={btn(rate === r)} onClick={() => setRate(r)}>{r}x</button>)}
          {ref && <button style={btn(false)} onClick={jumpEvent}><SkipForward size={16} style={{ verticalAlign: -3 }} aria-hidden /> Jump to {label}</button>}
          <span style={{ flex: 1 }} />
          {models.length > 0 ? <span style={{ color: '#94A3B8', fontSize: 13 }}>Body</span> : null}
          {models.map((id) => <button key={id} style={{ ...btn(model === id), borderColor: model === id ? COLOUR[id] : '#1E2A52', color: model === id ? COLOUR[id] : '#CBD5E1' }} onClick={() => setModel(id)}>{NAME[id]}</button>)}
        </div>
        {timing && <>
          <input type="range" min={0} max={frames - 1} value={frame} onChange={(e) => { videoRef.current?.pause(); seek(Number(e.target.value)); }} aria-label="Frame" style={{ width: '100%', accentColor: GOLD }} />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', color: '#94A3B8', fontSize: 13 }}>
            <span>Frame {frame} · {(frame / fps).toFixed(2)} s</span>
            <span style={{ flex: 1 }} />
            {keys.map((k) => <button key={k.frame} style={btn(frame === k.frame)} onClick={() => { videoRef.current?.pause(); seek(k.frame); }}>{k.label === `${k.frame}` ? k.frame : `${k.label} ${k.frame}`}</button>)}
          </div>
        </>}
      </section>

      {models.length > 0 && ref && <section style={{ ...PANEL, padding: 16, display: 'grid', gap: 12 }}>
        <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: 18, margin: 0 }}>Metrics</h2>
        <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          <Stat label="Front knee" value={m?.knee} colour={model ? COLOUR[model] : SKY} />
          <Stat label="Forward lean" value={m?.fwd} colour={model ? COLOUR[model] : SKY} />
          <Stat label="Side bend" value={m?.side} colour={model ? COLOUR[model] : SKY} />
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead><tr style={{ color: '#94A3B8', textAlign: 'left' }}><th style={{ padding: 6 }}>At {label} ({ref.releaseTime.toFixed(2)} s)</th><th>Front knee</th><th>Forward lean</th><th>Side bend</th></tr></thead>
            <tbody>
              {models.map((id) => { const mm = manifests[id]; const r = mm?.metrics[mm.keyFrames.release]; return (
                <tr key={id} style={{ borderTop: '1px solid #1E2A52' }}>
                  <td style={{ padding: 6, color: COLOUR[id] }}>{NAME[id]}</td>
                  <td>{r ? r.knee.toFixed(1) : ''}</td><td>{r ? r.fwd.toFixed(1) : ''}</td><td>{r ? r.side.toFixed(1) : ''}</td>
                </tr>); })}
            </tbody>
          </table>
        </div>
        <p style={{ margin: 0, color: '#CBD5E1', fontSize: 14 }}>Front knee is the stable number across methods. Forward lean and side bend change a lot between models from one phone view: indicative only.</p>
        {ref.licence && <p style={{ margin: 0, color: '#64748B', fontSize: 12 }}>{ref.licence}</p>}
        {ref.overlayNote && <p style={{ margin: 0, color: '#64748B', fontSize: 12 }}>{ref.overlayNote}</p>}
      </section>}
      {notes.length > 0 && <section style={{ ...PANEL, padding: 16, display: 'grid', gap: 6 }}>
        {notes.map((n, i) => <p key={i} style={{ margin: 0, color: '#94A3B8', fontSize: 13 }}>{n}</p>)}
      </section>}
    </>
  );
}

function Stat({ label, value, colour }: { label: string; value: number | undefined; colour: string }) {
  return (
    <div style={{ background: '#080F26', borderRadius: 10, padding: 12 }}>
      <div style={{ color: '#94A3B8', fontSize: 12 }}>{label}</div>
      <div style={{ color: colour, fontFamily: 'var(--font-syne)', fontSize: 24 }}>{value === undefined ? '' : `${value.toFixed(1)}°`}</div>
    </div>
  );
}

function Shell({ children, credit, mark }: { children: React.ReactNode; credit: string; mark: string }) {
  return (
    <div style={{ minHeight: '100vh', background: NAVY, color: '#E2E8F0', fontFamily: 'var(--font-inter)' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 50, background: GOLD, color: NAVY, padding: '6px 16px', fontWeight: 700, fontSize: 13, textAlign: 'center' }}>{mark}</div>
      {children}
      <footer style={{ position: 'fixed', left: 0, right: 0, bottom: 0, background: '#04091Acc', borderTop: '1px solid #1E2A52', padding: '6px 16px', fontSize: 11, color: '#94A3B8', backdropFilter: 'blur(6px)' }}>
        {credit}
      </footer>
    </div>
  );
}
