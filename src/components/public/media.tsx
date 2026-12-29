'use client';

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
  const src = `/site/product/${shot}-${audience ?? audienceFor(shot)}-${device}.webp`;
  const w = width ?? (device === 'phone' ? 780 : 1920), h = height ?? (device === 'phone' ? 1688 : 1200);
  const r = ratio ?? (device === 'phone' ? '780/1688' : '1920/1200');
  return (
    <figure className={`pub-product ${className ?? ''}`.trim()} data-device={device} data-shot={shot} style={style}>
      {missing ? (
        <div className="pub-product-ph" style={{ '--ratio': r } as CSSProperties} role="img" aria-label={`${alt} (screen capture to be added)`}>
          <b>{shot.replace(/-/g, ' ')}</b>
          <span>Product capture to be added. Illustrative, synthetic data.</span>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={img} className="pub-product-img" src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" width={w} height={h} onError={() => setMissing(true)} />
      )}
      <figcaption>{caption ? `${caption}. ` : ''}Illustrative screen with synthetic data.</figcaption>
    </figure>
  );
}

/**
 * An editorial photograph frame. With `src` it shows the cleared photograph (object-fit cover, `position` sets the crop focus) and an optional credit line.
 * Without `src` it is a clearly labelled placeholder: a dark frame carrying the shot brief, never a stock or generated picture.
 * To go live drop the licensed file into public/site/photo/ and pass `src` (see MISSING_ASSET_REQUIREMENTS.md for the placement table).
 * Each slot needs a unique `id`; `shot` is the short subject line and `brief` the exact requirement (grep for `<PhotoSlot` to build the asset list).
 */
export function PhotoSlot({ id, ratio = '4/3', shot, brief, spec, src, alt, credit, position, sizes, className, style }: {
  id: string; ratio?: string; shot?: string; brief: string; spec?: string; src?: string; alt?: string; credit?: string; position?: string; sizes?: string; className?: string; style?: CSSProperties;
}) {
  const [failed, setFailed] = useState(false);
  const entry = PHOTOS[id];
  const files = entry?.files ?? [];
  const biggest = files[files.length - 1];
  const filled = (Boolean(src) || Boolean(biggest)) && !failed;
  const headline = shot ?? brief.split(/[.;]/)[0];
  const imgSrc = src ?? biggest?.src;
  const srcSet = !src && files.length > 1 ? files.map(f => `${f.src} ${f.w}w`).join(', ') : undefined;
  const imgAlt = alt ?? entry?.alt ?? '';
  const focus = position ?? entry?.position;
  return (
    <figure className={`pub-photo ${filled ? 'is-filled' : 'is-slot'} ${className ?? ''}`.trim()} data-photo-slot={id} style={{ '--ratio': ratio, ...style } as CSSProperties}>
      {filled ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="pub-photo-img" src={imgSrc} srcSet={srcSet} sizes={srcSet ? (sizes ?? '(min-width: 1024px) 50vw, 100vw') : undefined} width={biggest && !src ? biggest.w : undefined} height={biggest && !src ? biggest.h : undefined} alt={imgAlt} loading="lazy" decoding="async" style={{ ...(focus ? { objectPosition: focus } : null), ...(entry ? { backgroundColor: entry.colour } : null) }} onError={() => setFailed(true)} />
      ) : (
        <div className="pub-photo-slate" role="img" aria-label={`Photograph to be supplied: ${headline}`}>
          <span className="pub-photo-tick" data-c="tl" /><span className="pub-photo-tick" data-c="tr" /><span className="pub-photo-tick" data-c="bl" /><span className="pub-photo-tick" data-c="br" />
          <span className="pub-photo-tag">Photograph to be supplied</span>
          <b className="pub-photo-shot">{headline}</b>
          <span className="pub-photo-brief">{brief}</span>
          {spec ? <span className="pub-photo-spec">{spec}</span> : null}
        </div>
      )}
      {filled && credit ? <figcaption className="pub-photo-credit">{credit}</figcaption> : null}
    </figure>
  );
}
