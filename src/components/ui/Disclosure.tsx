'use client';

// A V6 expandable block: a real button with a vector chevron, and a panel that opens and closes smoothly.
// It replaces the browser's bare <details> triangle. Pure presentation: no state leaves it.
import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown, type LucideIcon } from 'lucide-react';

const CSS = `
.v6-disc-chevron { transition: transform 220ms ease; }
.v6-disc[data-open="true"] .v6-disc-chevron { transform: rotate(180deg); }
.v6-disc-panel { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 240ms ease; }
.v6-disc[data-open="true"] .v6-disc-panel { grid-template-rows: 1fr; }
.v6-disc-panel > div { overflow: hidden; min-height: 0; }
.v6-disc-head:focus-visible { outline: 2px solid #C6FF1A; outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .v6-disc-chevron, .v6-disc-panel { transition: none; } }
`;

const shell: CSSProperties = { background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16 };

type Props = {
  title: string;
  /** One quiet line under the title, shown while closed */
  hint?: string;
  icon?: LucideIcon;
  children: ReactNode;
  defaultOpen?: boolean;
  /** 'card' is the full action card; 'pill' is a small inline toggle for notes that can wait */
  variant?: 'card' | 'pill';
  /** Right-hand text on the pill, for example a count */
  badge?: string;
  testId?: string;
};

export function Disclosure({ title, hint, icon: Icon, children, defaultOpen = false, variant = 'card', badge, testId }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const panel = useId();
  const pill = variant === 'pill';
  return (
    <div className="v6-disc" data-open={open} data-testid={testId} style={pill ? { borderRadius: 14, background: 'rgba(240,226,190,0.08)', border: '1px solid rgba(240,226,190,0.28)' } : shell}>
      <style>{CSS}</style>
      <button type="button" className="v6-disc-head" aria-expanded={open} aria-controls={panel} onClick={() => setOpen((o) => !o)}
        style={{ all: 'unset', boxSizing: 'border-box', width: '100%', minHeight: pill ? 44 : 60, display: 'flex', alignItems: 'center', gap: 12, padding: pill ? '8px 14px' : '12px 16px', cursor: 'pointer', color: '#fff', borderRadius: pill ? 14 : 16 }}>
        {Icon && (
          <span aria-hidden style={{ width: 36, height: 36, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'rgba(198,255,26,0.12)', color: '#C6FF1A', flex: 'none' }}>
            <Icon size={20} strokeWidth={2} />
          </span>
        )}
        <span style={{ flex: 1, display: 'grid', gap: 2, minWidth: 0 }}>
          <span style={{ fontSize: pill ? 14 : 16, fontWeight: 700, color: pill ? '#F0E2BE' : '#fff' }}>{title}</span>
          {hint && !open && !pill && <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.65)' }}>{hint}</span>}
        </span>
        {badge && <span style={{ fontSize: 12, fontWeight: 700, color: '#F0E2BE' }}>{badge}</span>}
        <ChevronDown className="v6-disc-chevron" aria-hidden size={20} color={pill ? '#F0E2BE' : '#C6FF1A'} />
      </button>
      <div id={panel} role="region" aria-label={title} className="v6-disc-panel">
        <div>
          <div style={{ padding: pill ? '0 14px 14px' : '4px 16px 16px', display: 'grid', gap: 12 }}>{children}</div>
        </div>
      </div>
    </div>
  );
}
