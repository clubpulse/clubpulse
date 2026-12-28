'use client';

export type ClipView = '2d' | '3d';

/** Clip > 2D | 3D. Two tabs on one page: choosing one changes what is shown, not the page. */
export function ClipViewToggle({ active, onSelect, onIntent }: { active: ClipView; onSelect: (view: ClipView) => void; onIntent?: (view: ClipView) => void }) {
  const item = (on: boolean) => ({
    display: 'flex', alignItems: 'center', minHeight: 40, padding: '0 20px', borderRadius: 999, border: 'none', fontWeight: 700, fontSize: 13, cursor: 'pointer',
    background: on ? '#C6FF1A' : 'transparent', color: on ? '#0A1024' : 'rgba(240,226,190,.8)',
  }) as const;
  const tab = (view: ClipView, label: string) => (
    <button type="button" role="tab" aria-label={view === '3d' ? '3D movement visualisation' : 'Recorded footage'} aria-selected={active === view} onClick={() => onSelect(view)} onPointerEnter={() => onIntent?.(view)} onFocus={() => onIntent?.(view)} style={item(active === view)}>{label}</button>
  );
  return (
    <div role="tablist" aria-label="Clip view" style={{ display: 'inline-flex', gap: 4, padding: 4, borderRadius: 999, border: '1px solid rgba(240,226,190,.14)', background: '#0A1024', marginBottom: 16 }}>
      {tab('2d', '2D')}
      {tab('3d', '3D')}
    </div>
  );
}
