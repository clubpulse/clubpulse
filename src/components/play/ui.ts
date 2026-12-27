import type { CSSProperties } from 'react';

// Shared inline styles for the Play, Games and Scores admin screens (matches the dashboard look).
export const card: CSSProperties = {
  background: '#121A36',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '16px',
  padding: '18px',
  minWidth: 0,
};

export const cardTitle: CSSProperties = {
  margin: '0 0 4px',
  fontSize: '12px',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  color: 'rgba(255,255,255,0.75)',
};

export const muted: CSSProperties = { margin: 0, fontSize: '13px', color: 'rgba(255,255,255,0.72)' };

export const h1: CSSProperties = {
  fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: '28px', color: '#fff', margin: 0, letterSpacing: '-0.02em',
};

export const twoCol: CSSProperties = {
  display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px',
};

export const row: CSSProperties = {
  display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 0',
  borderBottom: '1px solid rgba(255,255,255,0.06)', minWidth: 0,
};

export function pill(tone: 'gold' | 'blue' | 'green' | 'grey', disabled = false): CSSProperties {
  const tones = {
    gold: ['rgba(198,255,26,0.14)', 'rgba(198,255,26,0.45)', '#C6FF1A'],
    blue: ['rgba(198,255,26,0.12)', 'rgba(198,255,26,0.45)', '#C6FF1A'],
    green: ['rgba(34,197,94,0.12)', 'rgba(34,197,94,0.35)', '#22C55E'],
    grey: ['#121A36', 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.72)'],
  }[tone];
  return {
    flexShrink: 0, fontFamily: 'inherit', fontSize: '12px', fontWeight: 700, padding: '0 14px', minHeight: '44px', display: 'inline-flex', alignItems: 'center',
    borderRadius: '999px', background: tones[0], border: `1px solid ${tones[1]}`, color: tones[2],
    cursor: disabled ? 'default' : 'pointer', whiteSpace: 'nowrap', textDecoration: 'none',
  };
}

export const primaryBtn: CSSProperties = {
  fontFamily: 'inherit', fontSize: '14px', fontWeight: 700, color: '#0A1024',
  background: '#C6FF1A', border: 'none', borderRadius: '999px', minHeight: '44px', padding: '0 22px', cursor: 'pointer',
};

export const input: CSSProperties = {
  fontFamily: 'inherit', fontSize: '14px', padding: '0 12px', minHeight: '44px', borderRadius: '12px',
  border: '1px solid rgba(255,255,255,0.2)', background: '#121A36', color: '#fff', minWidth: 0,
};
