import Link from 'next/link';
import type { CSSProperties, ElementType, ReactNode } from 'react';

export type Tone = 'ivory' | 'carbon' | 'navy' | 'forest' | 'graphite' | 'lime';

/** Full-bleed section that sets the surface and text tokens for everything inside it. */
export function Band({ tone, id, pad, className, style, children, as: As = 'section', label }: {
  tone: Tone; id?: string; pad?: 's' | 'm' | 'l' | 'none'; className?: string; style?: CSSProperties; children: ReactNode; as?: ElementType; label?: string;
}) {
  return (
    <As id={id} data-tone={tone} data-pad={pad === 'm' ? undefined : pad} className={`pub-band ${className ?? ''}`.trim()} style={style} aria-label={label}>
      {children}
    </As>
  );
}

/** Centred content column, 1280px maximum. `wide` allows 1560px for full-bleed compositions. */
export function Wrap({ wide, className, style, children, as: As = 'div' }: { wide?: boolean; className?: string; style?: CSSProperties; children: ReactNode; as?: ElementType }) {
  return <As data-wide={wide ? '' : undefined} className={`pub-wrap ${className ?? ''}`.trim()} style={style}>{children}</As>;
}

/** 12 column grid. Children choose columns with className="pub-span-6 pub-start-7" (from 768px up; stacked below). */
export function Grid({ className, style, children, align }: { className?: string; style?: CSSProperties; children: ReactNode; align?: 'start' | 'center' | 'end' }) {
  return <div className={`pub-grid ${align ? `pub-align-${align}` : ''} ${className ?? ''}`.trim()} style={style}>{children}</div>;
}

export function Display({ as: As = 'h2', size = 'h2', className, style, children, id }: { as?: ElementType; size?: 'xl' | 'l' | 'h2' | 'h3'; className?: string; style?: CSSProperties; children: ReactNode; id?: string }) {
  return <As id={id} data-size={size} className={`pub-display ${className ?? ''}`.trim()} style={style}>{children}</As>;
}

/** Short rule plus label. `colour` sets the rule (use a pillar accent on dark surfaces). */
export function Eyebrow({ children, colour, className }: { children: ReactNode; colour?: string; className?: string }) {
  return <p className={`pub-eyebrow ${className ?? ''}`.trim()} style={colour ? ({ '--pub-eyebrow-colour': colour } as CSSProperties) : undefined}>{children}</p>;
}

export function Lede({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <p className={`pub-lede ${className ?? ''}`.trim()} style={style}>{children}</p>;
}

export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`pub-prose ${className ?? ''}`.trim()}>{children}</div>;
}

export function Caption({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={`pub-caption ${className ?? ''}`.trim()}>{children}</p>;
}

export type StatKind = 'observed' | 'estimated' | 'illustrative' | 'validated';
const KIND_LABEL: Record<StatKind, string> = { observed: 'Observed', estimated: 'Estimated', illustrative: 'Illustrative', validated: 'Validated' };

/** A figure with its evidence label. Never animate the number. */
export function Stat({ value, label, kind, note }: { value: ReactNode; label: ReactNode; kind: StatKind; note?: ReactNode }) {
  return (
    <div className="pub-stat" data-kind={kind}>
      <span className="pub-stat-value">{value}</span>
      <span className="pub-stat-label">{label}</span>
      <span className="pub-stat-kind">{KIND_LABEL[kind]}{note ? <span className="pub-sr">: {note}</span> : null}</span>
      {note ? <span className="pub-caption" style={{ margin: 0 }}>{note}</span> : null}
    </div>
  );
}

export function Rule({ strong }: { strong?: boolean }) {
  return <hr className="pub-rule" data-weight={strong ? 'strong' : undefined} />;
}

const ARROW = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

/** Primary: lime pill (navy on Lime bands). Secondary: outlined, 4px corners. */
export function Btn({ href, children, variant = 'primary', arrow = true, className, ...rest }: { href: string; children: ReactNode; variant?: 'primary' | 'secondary'; arrow?: boolean; className?: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const cls = `pub-btn ${className ?? ''}`.trim();
  const inner = <>{children}{arrow ? ARROW : null}</>;
  if (href.startsWith('/')) return <Link href={href} className={cls} data-variant={variant} {...rest}>{inner}</Link>;
  return <a href={href} className={cls} data-variant={variant} {...rest}>{inner}</a>;
}

export function TextLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const cls = `pub-textlink ${className ?? ''}`.trim();
  const inner = <>{children}{ARROW && <span aria-hidden="true" style={{ width: 16, height: 16, display: 'inline-flex' }}>{ARROW}</span>}</>;
  return href.startsWith('/') ? <Link href={href} className={cls}>{inner}</Link> : <a href={href} className={cls}>{inner}</a>;
}

// Convenience re-exports so a page can import every building block from one place.
export { Reveal, Parallax, ScrollStory } from './motion';
export { ProductFrame, PhotoSlot, CricketFilm } from './media';
