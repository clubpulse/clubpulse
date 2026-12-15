import Link from 'next/link';

export type SegItem = { key: string; label: string; href: string };

/** The design's segmented bar: Ink track, Lime active pill, 44px+ targets. Links, so each view keeps its own URL. */
export function Seg({ items, active, label }: { items: SegItem[]; active: string; label: string }) {
  return (
    <nav aria-label={label} style={{ display: 'grid', gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`, padding: 4, borderRadius: 14, background: '#121A36', maxWidth: 980 }}>
      {items.map((it) => {
        const on = it.key === active;
        return (
          <Link key={it.key} href={it.href} aria-current={on ? 'page' : undefined}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 10, textDecoration: 'none', textAlign: 'center', fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', background: on ? '#C6FF1A' : 'transparent', color: on ? '#0A1024' : 'rgba(255,255,255,0.8)' }}>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
