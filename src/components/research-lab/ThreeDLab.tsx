'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Box, Eye, EyeOff, Pause, Play, SkipForward } from 'lucide-react';
import type { AssetsResponse, AssetUrls } from '@/lib/research-lab/assets';
import { clampFrame, decodeFrame, drawOrder, keyFrameList, projectFrame, projectionFor, type Manifest, type ModelData } from '@/lib/research-lab/mesh';

type ModelId = 'gvhmr' | 'anny';
type Index = { credit?: string; mark?: string; notes?: string | string[]; video?: { path?: string } };

const NAVY = '#04091A', SKY = '#60A5FA', GOLD = '#EFC84A';
const COLOUR: Record<ModelId, string> = { gvhmr: SKY, anny: GOLD };
const NAME: Record<ModelId, string> = { gvhmr: 'GVHMR', anny: 'Anny' };
const REFRESH_MS = 480_000; // signed links last 600 s: ask for new ones well before that
const PANEL: React.CSSProperties = { background: '#0B1330', border: '1px solid #1E2A52', borderRadius: 12 };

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

export default function ThreeDLab() {
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState<Index | null>(null);
  const [manifests, setManifests] = useState<Partial<Record<ModelId, Manifest>>>({});
  const [meshes, setMeshes] = useState<Partial<Record<ModelId, ModelData>>>({});
  const [model, setModel] = useState<ModelId>('gvhmr');
  const [overlay, setOverlay] = useState(true);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [clipUrl, setClipUrl] = useState<string | null>(null);

  const urlsRef = useRef<AssetUrls | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef(0);
  const loading = useRef<Set<ModelId>>(new Set());

  const refreshUrls = useCallback(async () => {
    const res = await getJson<AssetsResponse>('/api/lab/3d/assets');
    urlsRef.current = res.urls;
    return res.urls;
  }, []);

  // First load: links, index, both manifests, the first model's mesh.
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const urls = await refreshUrls();
        const [idx, g, a] = await Promise.all([getJson<Index>(urls.index), getJson<Manifest>(urls.gvhmr.manifest), getJson<Manifest>(urls.anny.manifest)]);
        if (dead) return;
        setIndex(idx); setManifests({ gvhmr: g, anny: a }); setClipUrl(urls.clip);
      } catch (e) { if (!dead) setError(e instanceof Error ? e.message : 'Could not load'); }
    })();
    const t = setInterval(() => { refreshUrls().catch(() => undefined); }, REFRESH_MS);
    return () => { dead = true; clearInterval(t); };
  }, [refreshUrls]);

  // Mesh files load once per model, the first time it is shown.
  useEffect(() => {
    if (!manifests[model] || meshes[model] || loading.current.has(model)) return;
    loading.current.add(model);
    (async () => {
      try {
        const urls = urlsRef.current ?? (await refreshUrls());
        const [v, f] = await Promise.all([getBuf(urls[model].verts), getBuf(urls[model].faces)]);
        setMeshes((m) => ({ ...m, [model]: { verts: new Int16Array(v), faces: new Uint16Array(f) } }));
      } catch (e) { setError(e instanceof Error ? e.message : 'Could not load'); }
      finally { loading.current.delete(model); }
    })();
  }, [model, manifests, meshes, refreshUrls]);

  const manifest = manifests[model];
  const frames = manifest?.frames ?? 96;
  const fps = manifest?.fps ?? 30;

  // The video is the clock.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !clipUrl) return;
    const set = (t: number) => {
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
    const onError = async () => { // a link ran out: get new ones and carry on from the same place
      try { const at = v.currentTime; const u = await refreshUrls(); v.src = u.clip; v.currentTime = at; } catch { /* leave the error state */ }
    };
    v.addEventListener('seeked', onSeek); v.addEventListener('timeupdate', onSeek);
    v.addEventListener('play', onPlay); v.addEventListener('pause', onPause); v.addEventListener('error', onError);
    return () => {
      stop = true; cancelAnimationFrame(raf);
      v.removeEventListener('seeked', onSeek); v.removeEventListener('timeupdate', onSeek);
      v.removeEventListener('play', onPlay); v.removeEventListener('pause', onPause); v.removeEventListener('error', onError);
    };
  }, [clipUrl, fps, frames, refreshUrls]);

  useEffect(() => { if (videoRef.current) videoRef.current.playbackRate = rate; }, [rate, clipUrl]);

  const seek = (f: number) => { const v = videoRef.current; if (!v) return; const c = clampFrame(f, frames); v.currentTime = c / fps; frameRef.current = c; setFrame(c); };
  const toggle = () => { const v = videoRef.current; if (!v) return; if (v.paused) void v.play(); else v.pause(); };
  const jumpRelease = () => { videoRef.current?.pause(); seek(manifest?.keyFrames.release ?? 63); };

  // 2D overlay, drawn for the current frame.
  const scratch = useRef<{ xyz: Float32Array; u: Float32Array; v: Float32Array; w: Float32Array } | null>(null);
  useEffect(() => {
    const cv = overlayRef.current, box = boxRef.current;
    if (!cv || !box) return;
    const data = meshes[model];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = box.clientWidth, H = box.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!overlay || !manifest || !data) return;
    const n = manifest.vertexCount;
    if (!scratch.current || scratch.current.u.length !== n) scratch.current = { xyz: new Float32Array(n * 3), u: new Float32Array(n), v: new Float32Array(n), w: new Float32Array(n) };
    const s = scratch.current;
    decodeFrame(data, manifest, frame, s.xyz);
    projectFrame(s.xyz, projectionFor(manifest, frame), s.u, s.v, s.w);
    const order = drawOrder(data.faces, s.w, model === 'gvhmr');
    const sx = (cv.width / manifest.video.width), sy = (cv.height / manifest.video.height);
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
  }, [frame, overlay, model, meshes, manifest]);

  // Where to point the 3D camera: the middle of the first frame, standing on its lowest point.
  const stage = useMemo(() => {
    const d = meshes[model];
    if (!d || !manifest) return null;
    const xyz = decodeFrame(d, manifest, 0, new Float32Array(manifest.vertexCount * 3));
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < xyz.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], xyz[i + k]); hi[k] = Math.max(hi[k], xyz[i + k]); }
    return { centre: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2] as [number, number, number], floor: lo[2] };
  }, [meshes, model, manifest]);

  const keys = useMemo(() => (manifest ? keyFrameList(manifest) : []), [manifest]);
  const credit = index?.credit ?? 'Home Of Cricket (YouTube UNcqaPYxJDA) and the broadcaster. Rights remain with them.';
  const mark = index?.mark ?? 'PRIVATE · Research only · Ishwar and Hari';

  if (error) return <Shell credit={credit}><p style={{ color: '#F87171', padding: 24 }}>{error}</p></Shell>;
  if (!index || !manifest || !clipUrl) return <Shell credit={credit}><div style={{ ...PANEL, height: 360, maxWidth: 1200, margin: '48px auto 16px' }} /><p style={{ textAlign: 'center', color: '#CBD5E1' }}>Loading private research data</p></Shell>;

  const m = manifest.metrics[Math.min(frame, manifest.metrics.length - 1)];
  const rel = manifest.keyFrames.release;
  const relRow = (id: ModelId) => manifests[id]?.metrics[rel];
  const btn = (on: boolean): React.CSSProperties => ({ padding: '6px 12px', borderRadius: 8, border: `1px solid ${on ? GOLD : '#1E2A52'}`, background: on ? '#1B2447' : 'transparent', color: on ? GOLD : '#CBD5E1', cursor: 'pointer', fontSize: 14 });

  return (
    <Shell credit={credit}>
      <div style={{ position: 'fixed', top: 12, right: 12, zIndex: 50, background: GOLD, color: NAVY, padding: '6px 14px', borderRadius: 999, fontWeight: 700, fontSize: 13 }}>
        {mark}
      </div>
      <header style={{ maxWidth: 1200, margin: '0 auto', padding: '20px 16px 8px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Box className="gl gl-float" size={22} color={SKY} aria-hidden />
        <h1 style={{ fontFamily: 'var(--font-syne)', fontSize: 24, margin: 0 }}>3D research</h1>
      </header>
      <main style={{ maxWidth: 1200, margin: '0 auto', padding: '8px 16px 80px', display: 'grid', gap: 16 }}>
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
          <div ref={boxRef} style={{ ...PANEL, position: 'relative', aspectRatio: `${manifest.video.width} / ${manifest.video.height}`, overflow: 'hidden' }}>
            <video ref={videoRef} src={clipUrl} playsInline muted loop crossOrigin="anonymous" preload="auto" controlsList="nodownload noremoteplayback" disablePictureInPicture
              onContextMenu={(e) => e.preventDefault()} style={{ width: '100%', height: '100%', display: 'block', background: '#000' }} />
            <canvas ref={overlayRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
          </div>
          <div style={{ ...PANEL, aspectRatio: `${manifest.video.width} / ${manifest.video.height}`, overflow: 'hidden' }}>
            {stage && meshes[model] ? (
              <Canvas key={model} camera={{ up: [0, 0, 1], position: [stage.centre[0] + 2.6, stage.centre[1] - 3.2, stage.centre[2] + 1.2], fov: 40 }}>
                <color attach="background" args={[NAVY]} />
                <ambientLight intensity={0.7} />
                <directionalLight position={[3, -4, 6]} intensity={1.6} />
                <Body data={meshes[model]!} manifest={manifest} frameRef={frameRef} colour={COLOUR[model]} />
                <mesh position={[stage.centre[0], stage.centre[1], stage.floor - 0.002]}>
                  <planeGeometry args={[8, 8]} />
                  <meshStandardMaterial color="#0B1330" roughness={1} />
                </mesh>
                <gridHelper args={[8, 16, '#1E2A52', '#16204A']} rotation={[Math.PI / 2, 0, 0]} position={[stage.centre[0], stage.centre[1], stage.floor]} />
                <OrbitControls makeDefault target={stage.centre} enableDamping />
              </Canvas>
            ) : <p style={{ color: '#CBD5E1', padding: 24 }}>Loading {NAME[model]} mesh</p>}
          </div>
        </div>

        <section style={{ ...PANEL, padding: 16, display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <button style={btn(playing)} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
              {playing ? <Pause size={16} className="gl" aria-hidden /> : <Play size={16} className="gl gl-beat" aria-hidden />}
            </button>
            {[0.25, 0.5, 1].map((r) => <button key={r} style={btn(rate === r)} onClick={() => setRate(r)}>{r}x</button>)}
            <button style={btn(false)} onClick={jumpRelease}><SkipForward size={16} style={{ verticalAlign: -3 }} aria-hidden /> Jump to release</button>
            <button style={btn(overlay)} onClick={() => setOverlay((o) => !o)}>
              {overlay ? <Eye size={16} style={{ verticalAlign: -3 }} className="gl" aria-hidden /> : <EyeOff size={16} style={{ verticalAlign: -3 }} aria-hidden />} Overlay {overlay ? 'on' : 'off'}
            </button>
            <span style={{ flex: 1 }} />
            {(['gvhmr', 'anny'] as ModelId[]).map((id) => <button key={id} style={{ ...btn(model === id), borderColor: model === id ? COLOUR[id] : '#1E2A52', color: model === id ? COLOUR[id] : '#CBD5E1' }} onClick={() => setModel(id)}>{NAME[id]}</button>)}
          </div>
          <input type="range" min={0} max={frames - 1} value={frame} onChange={(e) => { videoRef.current?.pause(); seek(Number(e.target.value)); }} aria-label="Frame" style={{ width: '100%', accentColor: GOLD }} />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', color: '#94A3B8', fontSize: 13 }}>
            <span>Frame {frame} · {(frame / fps).toFixed(2)} s</span>
            <span style={{ flex: 1 }} />
            {keys.map((k) => <button key={k.frame} style={btn(frame === k.frame)} onClick={() => { videoRef.current?.pause(); seek(k.frame); }}>{k.label === `${k.frame}` ? k.frame : `${k.label} ${k.frame}`}</button>)}
          </div>
        </section>

        <section style={{ ...PANEL, padding: 16, display: 'grid', gap: 12 }}>
          <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: 18, margin: 0 }}>Metrics</h2>
          <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <Stat label="Front knee" value={m?.knee} colour={COLOUR[model]} />
            <Stat label="Forward lean" value={m?.fwd} colour={COLOUR[model]} />
            <Stat label="Side bend" value={m?.side} colour={COLOUR[model]} />
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead><tr style={{ color: '#94A3B8', textAlign: 'left' }}><th style={{ padding: 6 }}>At release ({manifest.releaseTime.toFixed(2)} s)</th><th>Front knee</th><th>Forward lean</th><th>Side bend</th></tr></thead>
              <tbody>
                {(['gvhmr', 'anny'] as ModelId[]).map((id) => { const r = relRow(id); return (
                  <tr key={id} style={{ borderTop: '1px solid #1E2A52' }}>
                    <td style={{ padding: 6, color: COLOUR[id] }}>{NAME[id]}</td>
                    <td>{r ? r.knee.toFixed(1) : ''}</td><td>{r ? r.fwd.toFixed(1) : ''}</td><td>{r ? r.side.toFixed(1) : ''}</td>
                  </tr>); })}
              </tbody>
            </table>
          </div>
          <p style={{ margin: 0, color: '#CBD5E1', fontSize: 14 }}>Front knee is the stable number across methods. Forward lean and side bend change a lot between models from one phone view: indicative only.</p>
          {manifest.licence && <p style={{ margin: 0, color: '#64748B', fontSize: 12 }}>{manifest.licence}</p>}
          {manifest.overlayNote && <p style={{ margin: 0, color: '#64748B', fontSize: 12 }}>{manifest.overlayNote}</p>}
        </section>
      </main>
    </Shell>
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

function Shell({ children, credit }: { children: React.ReactNode; credit: string }) {
  return (
    <div style={{ minHeight: '100vh', background: NAVY, color: '#E2E8F0', fontFamily: 'var(--font-inter)' }}>
      {children}
      <footer style={{ position: 'fixed', left: 0, right: 0, bottom: 0, background: '#04091Acc', borderTop: '1px solid #1E2A52', padding: '6px 16px', fontSize: 11, color: '#94A3B8', backdropFilter: 'blur(6px)' }}>
        {credit}
      </footer>
    </div>
  );
}
