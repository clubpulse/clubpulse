'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Crease } from './graphics';

/**
 * A captured product screen from public/site/product/<shot>-<device>.webp (device = desktop | phone).
 * Always labelled illustrative and synthetic. If the capture file is missing the frame shows a labelled placeholder, never a broken image.
 */
export function ProductFrame({ shot, alt, caption, device = 'desktop', ratio, priority, className, style, width, height }: {
  shot: string; alt: string; caption?: string; device?: 'desktop' | 'phone'; ratio?: string; priority?: boolean; className?: string; style?: CSSProperties; width?: number; height?: number;
}) {
  const [missing, setMissing] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => { const el = img.current; if (el && el.complete && el.naturalWidth === 0) setMissing(true); }, []);
  const src = `/site/product/${shot}-${device}.webp`;
  const r = ratio ?? (device === 'phone' ? '9/19' : '16/10');
  return (
    <figure className={`pub-product ${className ?? ''}`.trim()} data-device={device} data-shot={shot} style={style}>
      {missing ? (
        <div className="pub-product-ph" style={{ '--ratio': r } as CSSProperties} role="img" aria-label={`${alt} (screen capture to be added)`}>
          <b>{shot.replace(/-/g, ' ')}</b>
          <span>Product capture to be added. Illustrative, synthetic data.</span>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={img} className="pub-product-img" src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" width={width} height={height} onError={() => setMissing(true)} />
      )}
      <figcaption>{caption ? `${caption}. ` : ''}Illustrative screen with synthetic data.</figcaption>
    </figure>
  );
}

/**
 * Placeholder for a photograph that has not been cleared yet. Never use a stock or generated picture instead.
 * Each slot needs a unique `id`; `brief` is the exact requirement for the asset list (grep for `<PhotoSlot` to build it).
 */
export function PhotoSlot({ id, ratio = '4/3', brief, className, style }: { id: string; ratio?: string; brief: string; className?: string; style?: CSSProperties }) {
  return (
    <figure className={`pub-photo ${className ?? ''}`.trim()} data-photo-slot={id} style={{ '--ratio': ratio, ...style } as CSSProperties}>
      <Crease slice className="" stroke="rgba(245,244,239,.35)" accent="rgba(198,255,26,.8)" />
      <figcaption>
        <b>Photograph to be supplied</b>
        <span>{brief}</span>
      </figcaption>
    </figure>
  );
}
