// Small shared pieces of the Academy v1 screens. V8: ivory paper, ink type, teal rule. No emoji; icons are Glyph.
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Glyph } from '@/components/icons/Glyph';
import '@/components/phase07/p7.css';

export const card: CSSProperties = { background: '#ffffff', color: '#101211', borderLeft: '3px solid #0B5E57', borderRadius: 0, padding: 16, boxShadow: 'inset 0 0 0 1px rgba(16,18,17,0.12)' };
export const eyebrow: CSSProperties = { margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#0B5E57' };
export const primaryButton: CSSProperties = { textAlign: 'center', minHeight: 52, display: 'grid', placeItems: 'center', borderRadius: 4, border: 0, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, fontSize: 17, textDecoration: 'none', cursor: 'pointer', padding: '12px 16px' };
export const quietButton: CSSProperties = { minHeight: 48, display: 'grid', placeItems: 'center', borderRadius: 4, border: '1px solid rgba(16,18,17,0.28)', background: 'transparent', color: '#101211', fontWeight: 700, fontSize: 16, textDecoration: 'none', cursor: 'pointer', padding: '0 16px' };

export function AcademyFrame({ title, back, children, screen }: { title: string; back?: { href: string; label: string }; children: ReactNode; screen: string }) {
  return (
    <div data-academy-screen={screen} className="p7-academy" style={{ maxWidth: 720, margin: '0 auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {back && <Link href={back.href} className="app-arrow-link" style={{ color: '#101211' }}>{back.label}</Link>}
      {!back && <p className="v8-eyebrow" data-tone="teal">Academy</p>}
      <h1 className="p7-title">{title}</h1>
      {children}
    </div>
  );
}

/** A progress ring that draws itself in. value 0-1. */
export function Ring({ value, size = 64, label, centre, sub }: { value: number; size?: number; label?: string; centre?: string; sub?: string }) {
  const r = (size - 10) / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `${Math.round(v * 100)} percent`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(16,18,17,0.16)" strokeWidth={6} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#0B5E57" strokeWidth={6} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ animation: 'academy-ring 900ms ease-out both', ['--ring-from' as string]: c }} />
      {centre && <text x={size / 2} y={size / 2 + (sub ? 3 : 6)} textAnchor="middle" fill="#101211" fontSize="20" fontWeight="800" style={{ fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontVariantNumeric: 'tabular-nums' }}>{centre}</text>}
      {centre && sub && <text x={size / 2} y={size / 2 + 16} textAnchor="middle" fill="#3d4440" fontSize="12" fontWeight="600" style={{ fontFamily: 'Inter, sans-serif', letterSpacing: '0.04em' }}>{sub}</text>}
      <style>{`@keyframes academy-ring { from { stroke-dashoffset: var(--ring-from); } } @media (prefers-reduced-motion: reduce) { circle { animation: none !important; } }`}</style>
    </svg>
  );
}

/** A quiet animated tick: the circle draws, then the tick. */
export function AnimatedTick({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" role="img" aria-label="Done">
      <circle cx="36" cy="36" r="31" fill="none" stroke="#0B5E57" strokeWidth="4" strokeDasharray="195" strokeDashoffset="0" style={{ animation: 'academy-draw 700ms ease-out both' }} />
      <path d="M22 37 L32 47 L51 26" fill="none" stroke="#0B5E57" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="50" style={{ animation: 'academy-draw 500ms 500ms ease-out both' }} />
      <style>{`@keyframes academy-draw { from { stroke-dashoffset: 195; opacity: .4; } to { stroke-dashoffset: 0; opacity: 1; } } @media (prefers-reduced-motion: reduce) { circle, path { animation: none !important; } }`}</style>
    </svg>
  );
}

export function Mark({ done, label }: { done: boolean; label: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: done ? '#0B5E57' : '#5c6560' }}>
      <Glyph e={done ? 'white-heavy-check-mark' : 'medium-white-circle'} size={14} motion="none" />{label}
    </span>
  );
}

export function LockNote({ children }: { children: ReactNode }) {
  return (
    <aside className="app-card app-cream" role="note" style={{ borderRadius: 0, padding: 16, background: '#F0E2BE', color: '#0A1024', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <Glyph e="lock" size={24} motion="none" />
      <div style={{ fontSize: 15, lineHeight: 1.5 }}>{children}</div>
    </aside>
  );
}

export function Illustration({ brief }: { brief: string }) {
  // Real player photography is not ready yet: a clean placeholder that carries the lesson's illustration brief.
  return (
    <figure data-illustration-placeholder style={{ margin: 0, ...card, display: 'grid', gap: 6, borderStyle: 'dashed' }}>
      <span style={eyebrow}>Illustration to come</span>
      <figcaption style={{ fontSize: 14, lineHeight: 1.45, color: '#3d4440' }}>{brief}</figcaption>
    </figure>
  );
}

/** The state for a level with no written lessons: calm, no lesson titles, no placeholder content. */
export function ComingSoon({ level }: { level: string }) {
  return (
    <section data-academy-state="coming-soon" aria-label={`${level} is coming soon`}
      style={{ borderRadius: 0, padding: 20, background: '#ffffff', color: '#101211', borderTop: '3px solid #0B5E57', display: 'grid', gap: 10, justifyItems: 'start' }}>
      <Glyph e="lock" size={28} motion="none" />
      <strong style={{ fontSize: 20 }}>Coming soon</strong>
      <span style={{ fontSize: 15, lineHeight: 1.5, color: '#3d4440' }}>{level} lessons are being written. They will appear here when they are ready.</span>
    </section>
  );
}
