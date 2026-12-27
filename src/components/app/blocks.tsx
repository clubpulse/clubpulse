import Link from 'next/link';
import type { ReactNode } from 'react';
import { AppIcon } from '@/components/app/AppIcon';

/** V6 list row from the App Dashboard design: tinted 38px icon, title and sub, optional tag, chevron. */
export function ListRow({ href, icon, title, sub, tag, color = '#C6FF1A' }: { href?: string; icon: string; title: ReactNode; sub?: ReactNode; tag?: string; color?: string }) {
  const rowStyle = { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', minHeight: 52, borderBottom: '1px solid rgba(255,255,255,0.08)', color: '#fff', textDecoration: 'none' } as const;
  const body = (
    <>
      <span style={{ flex: 'none', width: 28, display: 'grid', placeItems: 'center', color }}><AppIcon name={icon} size={18} stroke={1.8} draw={false} /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 15, fontWeight: 600 }}>{title}</span>
        {sub && <span style={{ display: 'block', fontSize: 12, lineHeight: 1.4, color: 'rgba(255,255,255,0.72)', marginTop: 2 }}>{sub}</span>}
      </span>
      {tag && <span style={{ flex: 'none', fontSize: 13, fontWeight: 700, color }}>{tag}</span>}
      {href && <span style={{ flex: 'none', color: 'rgba(255,255,255,0.72)', display: 'inline-flex' }}><AppIcon name="chevron" size={16} stroke={2} draw={false} /></span>}
    </>
  );
  // A row with no destination (a link the club has not confirmed yet) is shown but does not open anything
  return href ? <Link href={href} style={rowStyle}>{body}</Link> : <div style={rowStyle}>{body}</div>;
}

export function PageTitle({ children, tag }: { children: ReactNode; tag?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 34, letterSpacing: '-0.01em', lineHeight: 1.05 }}>{children}</h1>
      {tag && <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: '#C6FF1A' }}>{tag}</span>}
    </div>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p style={{ margin: 0, fontSize: 13, lineHeight: 1.45, color: 'rgba(255,255,255,0.72)' }}>{children}</p>;
}

export function PillLink({ href, children, color = '#C6FF1A' }: { href: string; children: ReactNode; color?: string }) {
  return <Link href={href} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 50, padding: '0 22px', borderRadius: 8, background: color, color: '#0A1024', fontWeight: 800, fontSize: 15, textDecoration: 'none', alignSelf: 'flex-start' }}>{children}</Link>;
}
