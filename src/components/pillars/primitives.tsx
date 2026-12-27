import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Icon, type IconName } from './icons';

export type Surface = 'navy' | 'carbon' | 'ivory' | 'forest';

/** A full-width band. Surface and spacing are chosen per section, so each pillar sets its own rhythm. */
export function Band({ id, surface = 'navy', space = 'md', label, children, className = '' }: { id?: string; surface?: Surface; space?: 'sm' | 'md' | 'lg'; label?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={label} className={`pl-band pl-${surface} pl-space-${space} ${className}`.trim()}>
      <div className="pl-wrap" data-in-view="0.8">{children}</div>
    </section>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="pl-eyebrow-clip"><span className="pl-eyebrow" data-a-t="">{children}</span></span>
  );
}

export function H1({ id, children }: { id: string; children: ReactNode }) {
  return <h1 id={id} className="pl-h1" data-a-h="">{children}</h1>;
}

export function H2({ id, children }: { id: string; children: ReactNode }) {
  return <h2 id={id} className="pl-h2" data-a-h="">{children}</h2>;
}

export function Lede({ children, max = 46 }: { children: ReactNode; max?: number }) {
  return <p className="pl-lede" data-a-p="" data-indent="0px" style={{ maxWidth: `${max}ch` }}>{children}</p>;
}

/** The lime pill used site-wide. `tone="ink"` is the navy pill for light surfaces. */
export function Cta({ href, children, tone = 'lime', anchor }: { href: string; children: ReactNode; tone?: 'lime' | 'ink'; anchor?: string }) {
  const inner = (
    <>
      {children}
      <span className="pl-cta-icon"><Icon name="arrow" size={16} /></span>
    </>
  );
  return (
    <span className="pl-cta-clip">
      {anchor ? (
        <a href={href} data-anchor={anchor} className={`pl-cta pl-cta-${tone}`} data-a-t="">{inner}</a>
      ) : (
        <Link href={href} className={`pl-cta pl-cta-${tone}`} data-a-t="">{inner}</Link>
      )}
    </span>
  );
}

export function TextLink({ href, children, anchor }: { href: string; children: ReactNode; anchor?: string }) {
  return anchor
    ? <a href={href} data-anchor={anchor} className="pl-textlink">{children}</a>
    : <Link href={href} className="pl-textlink">{children}</Link>;
}

/** Plain-language label for anything that is an example rather than a real result. */
export function SampleTag({ children = 'Illustrative demonstration' }: { children?: ReactNode }) {
  return <span className="pl-sample">{children}</span>;
}

export function Note({ children, tone = 'dark' }: { children: ReactNode; tone?: 'dark' | 'light' }) {
  return <p className={`pl-note pl-note-${tone}`} data-a-o="">{children}</p>;
}

export function Figure({ src, alt, ratio = '4 / 3', position = '50% 50%', priority = false }: { src: string; alt: string; ratio?: string; position?: string; priority?: boolean }) {
  const style: CSSProperties = { aspectRatio: ratio };
  return (
    <div className="pl-figure" style={style} data-a-o="">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" style={{ objectPosition: position }} />
    </div>
  );
}

export function Header({ eyebrow, title, id, intro }: { eyebrow?: string; title: string; id: string; intro?: ReactNode }) {
  return (
    <div className="pl-header">
      <div data-a-l="" className="pl-rule" />
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <H2 id={id}>{title}</H2>
      {intro && <Lede max={58}>{intro}</Lede>}
    </div>
  );
}

/**
 * Video-first media slot. Shows approved footage when a `video` source is supplied, otherwise the still photograph as the
 * credible fallback. Nothing is generated or simulated: no footage is shown unless it exists and has been approved.
 */
export function MediaSlot({ poster, alt, video, ratio = '16 / 10', position = '50% 50%', priority = false }: { poster: string; alt: string; video?: { src: string; type: string; caption?: string }; ratio?: string; position?: string; priority?: boolean }) {
  if (!video) return <Figure src={poster} alt={alt} ratio={ratio} position={position} priority={priority} />;
  return (
    <div className="pl-figure" style={{ aspectRatio: ratio }} data-a-o="">
      <video controls playsInline muted preload="metadata" poster={poster} aria-label={alt} style={{ objectPosition: position }}>
        <source src={video.src} type={video.type} />
        {video.caption ? <track kind="captions" src={video.caption} srcLang="en" label="English" default /> : null}
      </video>
    </div>
  );
}
