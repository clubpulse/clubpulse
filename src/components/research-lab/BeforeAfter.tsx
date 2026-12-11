import { Columns2, Crosshair, ListChecks, Repeat, Ruler, ShieldCheck, TrendingUp, type LucideIcon } from 'lucide-react';
import { BEFORE_AFTER, type CompareRow } from './before-after';

const GOLD = '#EFC84A';
const SKY = '#60A5FA';
const PANEL: React.CSSProperties = { background: '#0B1330', border: '1px solid #1E2A52', borderRadius: 12 };

const ICONS: Record<string, LucideIcon> = {
  'bad-clips': ShieldCheck,
  moment: Crosshair,
  consistency: Repeat,
  checks: ListChecks,
  angles: Ruler,
  screen: Columns2,
};

function Side({ label, value, now }: { label: string; value: string; now: boolean }) {
  return (
    <div style={{
      background: now ? '#101A3D' : '#080F26',
      border: `1px solid ${now ? GOLD : '#1E2A52'}`,
      borderRadius: 12,
      padding: '12px 14px',
      display: 'grid',
      gap: 6,
      minWidth: 0,
    }}>
      <div style={{ color: now ? GOLD : '#94A3B8', fontSize: 12, fontWeight: 700, letterSpacing: 0.3 }}>{label}</div>
      <div style={{ color: now ? '#F8FAFC' : '#CBD5E1', fontFamily: 'var(--font-syne)', fontSize: now ? 20 : 16, lineHeight: 1.35 }}>{value}</div>
    </div>
  );
}

function Row({ row, index }: { row: CompareRow; index: number }) {
  const Icon = ICONS[row.id] ?? TrendingUp;
  return (
    <li style={{ display: 'grid', gap: 8, listStyle: 'none', margin: 0, padding: 0 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <span className="gl gl-float" style={{ display: 'inline-flex', animationDelay: `${index * 0.35}s` }}>
          <Icon size={18} color={SKY} aria-hidden />
        </span>
        <h3 style={{ margin: 0, fontFamily: 'var(--font-syne)', fontSize: 18 }}>{row.title}</h3>
      </div>
      <p style={{ margin: 0, color: '#94A3B8', fontSize: 14, lineHeight: 1.45 }}>{row.detail}</p>
      <div style={{ display: 'grid', gap: 10, gridTemplateColumns: row.left ? 'repeat(auto-fit, minmax(220px, 1fr))' : '1fr' }}>
        {row.left ? <Side label={row.left.label} value={row.left.value} now={false} /> : null}
        <Side label={row.right.label} value={row.right.value} now />
      </div>
    </li>
  );
}

export default function BeforeAfter() {
  return (
    <section aria-label="Before vs Now" style={{ ...PANEL, padding: 16, display: 'grid', gap: 18 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <span className="gl gl-float" style={{ display: 'inline-flex' }}>
          <TrendingUp size={22} color={GOLD} aria-hidden />
        </span>
        <div>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-syne)', fontSize: 22 }}>Before vs Now</h2>
          <p style={{ margin: '4px 0 0', color: '#94A3B8', fontSize: 14 }}>A plain look at how far the scoring has come.</p>
        </div>
      </div>
      <ul style={{ display: 'grid', gap: 18, margin: 0, padding: 0 }}>
        {BEFORE_AFTER.map((row, index) => <Row key={row.id} row={row} index={index} />)}
      </ul>
    </section>
  );
}
