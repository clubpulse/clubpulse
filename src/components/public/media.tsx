'use client';

import { useStageRatio } from './stage';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import photoManifest from './photo-manifest.json';

type PhotoEntry = { alt: string; position: string; colour: string; files: { src: string; w: number; h: number }[] };
/** Cleared photographs by slot id (built by scripts/creative-review/build-photos.mjs from the private media pack; see docs/design-v7-clean/creative-redesign/PHOTOGRAPHY_INTEGRATION.md). */
const PHOTOS = photoManifest as Record<string, PhotoEntry>;

const PARENT = new Set(['consent-list', 'junior-record', 'my-juniors', 'parent-home']);
/** File audience segment for a captured screen: captures are named <screen>-<audience>-<device>.webp (see public/site/product/manifest.json). */
export function audienceFor(shot: string): string {
  if (PARENT.has(shot)) return 'parent';
  if (shot.startsWith('coach-')) return 'coach';
  if (shot.startsWith('club-')) return 'admin';
  return 'adult-player';
}

/**
 * A captured product screen from public/site/product/<shot>-<audience>-<device>.webp (device = desktop | phone; the audience is looked up from the screen, or passed).
 * Always labelled illustrative and synthetic. If the capture file is missing the frame shows a labelled placeholder, never a broken image.
 */
export function ProductFrame({ shot, alt, caption, device = 'desktop', audience, ratio, priority, className, style, width, height }: {
  shot: string; audience?: string; alt: string; caption?: string; device?: 'desktop' | 'phone'; ratio?: string; priority?: boolean; className?: string; style?: CSSProperties; width?: number; height?: number;
}) {
  const [missing, setMissing] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => { const el = img.current; if (el && el.complete && el.naturalWidth === 0) setMissing(true); }, []);
  const stage = useStageRatio();
  const src = `/site/product/${shot}-${audience ?? audienceFor(shot)}-${device}.webp`;
  const w = width ?? (device === 'phone' ? 780 : 1920), h = height ?? (device === 'phone' ? 1688 : 1200);
  const r = ratio ?? (device === 'phone' ? '780/1688' : '1920/1200');
  return (
    <figure className={`pub-product ${className ?? ''}`.trim()} data-device={device} data-shot={shot} style={style}>
      {missing ? (
        <div className="pub-product-ph" style={{ '--ratio': r } as CSSProperties} role="img" aria-label={`${alt} (screen capture to be added)`}>
          <b>{shot.replace(/-/g, ' ')}</b>
          <span>Product capture to be added.</span>
        </div>
      ) : (
        stage ? (
          <div className="pub-product-stage" style={{ aspectRatio: String(stage) }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={img} className="pub-product-img" src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" width={w} height={h} onError={() => setMissing(true)} />
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={img} className="pub-product-img" src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" width={w} height={h} onError={() => setMissing(true)} />
        )
      )}
      <figcaption>{caption ? `${caption}. ` : ''}Example data.</figcaption>
    </figure>
  );
}

/**
 * An editorial photograph frame. It shows a cleared photograph from public/site/photo (built by scripts/creative-review/build-photos.mjs from the private originals,
 * object-fit cover, `position` sets the crop focus). A slot with no photograph renders nothing: published pages never show a placeholder or a "to be supplied" slate.
 * Outstanding photography requirements are kept in docs/design-v7-clean/creative-redesign/MISSING_ASSET_REQUIREMENTS.md.
 */
export function PhotoSlot({ id, ratio = '4/3', src, alt, credit, position, sizes, className, style, priority }: {
  id: string; ratio?: string; src?: string; alt?: string; credit?: string; position?: string; sizes?: string; className?: string; style?: CSSProperties; priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const entry = PHOTOS[id];
  const files = entry?.files ?? [];
  const biggest = files[files.length - 1];
  const imgSrc = src ?? biggest?.src;
  if (!imgSrc || failed) return null;
  const srcSet = !src && files.length > 1 ? files.map(f => `${f.src} ${f.w}w`).join(', ') : undefined;
  const focus = position ?? entry?.position;
  return (
    <figure className={`pub-photo is-filled ${className ?? ''}`.trim()} data-photo-slot={id} style={{ '--ratio': ratio, ...style } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pub-photo-img" src={imgSrc} srcSet={srcSet} sizes={srcSet ? (sizes ?? '(min-width: 1024px) 50vw, 100vw') : undefined} width={biggest && !src ? biggest.w : undefined} height={biggest && !src ? biggest.h : undefined} alt={alt ?? entry?.alt ?? ''} loading={priority ? 'eager' : 'lazy'} decoding="async" style={{ ...(focus ? { objectPosition: focus } : null), ...(entry ? { backgroundColor: entry.colour } : null) }} onError={() => setFailed(true)} />
      {credit ? <figcaption className="pub-photo-credit">{credit}</figcaption> : null}
    </figure>
  );
}

/**
 * Cinematic background film for an editorial band (fills its positioned parent). Genuine, licensed footage only; never presented as ShiftUp analysis.
 * Behaviour: muted, playsInline, plays once and rests on its last frame; nothing is downloaded until the band is near the viewport; plays only while
 * at least a third of it is visible and the tab is visible; shows the poster alone for reduced motion or data saver; has a visible Pause / Play / Replay control.
 * The poster is always in the layout, so there is no layout shift and no blank frame. Files: public/site/video/<name>-{1080,720}.mp4 and <name>-poster-{1920,960}.webp.
 */
export function CricketFilm({ name, label = 'film' }: { name: string; label?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [motion, setMotion] = useState(false);
  const [armed, setArmed] = useState(false);
  const [state, setState] = useState<'idle' | 'playing' | 'paused' | 'ended'>('idle');
  const inView = useRef(false);
  const userPaused = useRef(false);
  const ended = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const apply = () => setMotion(!mq.matches && !conn?.saveData);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  const tryPlay = () => {
    const v = vid.current;
    if (!v || userPaused.current || ended.current || !inView.current || document.hidden) return;
    v.muted = true;
    const p = v.play();
    if (p && typeof p.catch === 'function') p.catch(() => setState('paused'));
  };

  useEffect(() => {
    const el = box.current;
    if (!el || !motion) { vid.current?.pause(); return; }
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) setArmed(true);
        inView.current = e.intersectionRatio >= 0.33;
        if (inView.current) tryPlay(); else vid.current?.pause();
      }
    }, { rootMargin: '240px 0px', threshold: [0, 0.33] });
    io.observe(el);
    const vis = () => { if (document.hidden) vid.current?.pause(); else tryPlay(); };
    document.addEventListener('visibilitychange', vis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis); };
     
  }, [motion]);

  useEffect(() => { if (armed) tryPlay();   }, [armed]);

  const toggle = () => {
    const v = vid.current; if (!v) return;
    if (ended.current) { ended.current = false; userPaused.current = false; v.currentTime = 0; v.play().catch(() => setState('paused')); return; }
    if (v.paused) { userPaused.current = false; v.play().catch(() => setState('paused')); } else { userPaused.current = true; v.pause(); }
  };
  const base = `/site/video/${name}`;
  return (
    <div className="pub-film" ref={box} data-film={name} data-state={state} data-motion={motion ? 'on' : 'off'}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pub-film-poster" src={`${base}-poster-1920.webp`} srcSet={`${base}-poster-960.webp 960w, ${base}-poster-1920.webp 1920w`} sizes="100vw" width={1920} height={1080} alt="" loading="lazy" decoding="async" />
      {motion && armed ? (
        <video ref={vid} className="pub-film-video" muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} disablePictureInPicture disableRemotePlayback
          onPlaying={() => setState('playing')} onPause={() => { if (!ended.current) setState('paused'); }} onEnded={() => { ended.current = true; setState('ended'); }}>
          <source src={`${base}-720.mp4`} type="video/mp4" media="(max-width: 768px)" />
          <source src={`${base}-1080.mp4`} type="video/mp4" />
        </video>
      ) : null}
      {motion && armed ? (
        <button type="button" className="pub-film-btn" onClick={toggle} aria-label={state === 'ended' ? `Replay ${label}` : state === 'playing' ? `Pause ${label}` : `Play ${label}`}>
          <span aria-hidden="true" data-i={state === 'ended' ? 'replay' : state === 'playing' ? 'pause' : 'play'} />
          {state === 'ended' ? 'Replay' : state === 'playing' ? 'Pause' : 'Play'}
        </button>
      ) : null}
    </div>
  );
}
