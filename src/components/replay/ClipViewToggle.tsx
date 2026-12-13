import Link from 'next/link';

/** Clip > 2D | 3D. 2D is the analysis page, 3D is the replay on the ground. */
export function ClipViewToggle({ active }: { active: '2d' | '3d' }) {
  const item = (on: boolean) => ({ display: 'flex', alignItems: 'center', minHeight: 40, padding: '0 20px', borderRadius: 999, fontWeight: 700, fontSize: 13, textDecoration: 'none', background: on ? '#FBBF24' : 'transparent', color: on ? '#0A1024' : 'rgba(255,255,255,.75)' }) as const;
  return (
    <div role="tablist" aria-label="Clip view" style={{ display: 'inline-flex', gap: 4, padding: 4, borderRadius: 999, border: '1px solid rgba(255,255,255,.1)', background: 'rgba(255,255,255,.04)', marginBottom: 16 }}>
      <Link role="tab" aria-selected={active === '2d'} href="/analyse" style={item(active === '2d')}>2D</Link>
      <Link role="tab" aria-selected={active === '3d'} href="/analyse/replay" style={item(active === '3d')}>3D</Link>
    </div>
  );
}
