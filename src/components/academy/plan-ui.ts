import type { CSSProperties } from 'react';
import type { PillTone } from '@/lib/academy/plan-status';

export const card: CSSProperties = { background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: 16 };
export const label: CSSProperties = { display: 'grid', gap: 6, fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.8)' };
export const field: CSSProperties = { width: '100%', minHeight: 48, boxSizing: 'border-box', borderRadius: 12, border: '1px solid rgba(255,255,255,0.35)', background: '#0A1024', color: '#fff', fontSize: 16, padding: '0 14px', font: 'inherit' };
export const area: CSSProperties = { ...field, minHeight: 88, padding: 12, resize: 'vertical' };
export const primary: CSSProperties = { minHeight: 48, borderRadius: 12, border: 0, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, fontSize: 16, padding: '0 20px', cursor: 'pointer' };
export const quiet: CSSProperties = { minHeight: 48, borderRadius: 12, border: '1px solid rgba(255,255,255,0.35)', background: 'transparent', color: '#fff', fontWeight: 700, fontSize: 16, padding: '0 20px', cursor: 'pointer' };
export const note: CSSProperties = { margin: 0, fontSize: 14, lineHeight: 1.5, color: 'rgba(255,255,255,0.75)' };

export const TONES: Record<PillTone, { bg: string; fg: string; border: string }> = {
  lime: { bg: 'rgba(198,255,26,0.14)', fg: '#C6FF1A', border: 'rgba(198,255,26,0.5)' },
  cream: { bg: 'rgba(240,226,190,0.14)', fg: '#F0E2BE', border: 'rgba(240,226,190,0.5)' },
  pink: { bg: 'rgba(248,80,154,0.14)', fg: '#F8509A', border: 'rgba(248,80,154,0.55)' },
  plain: { bg: 'rgba(255,255,255,0.08)', fg: '#FFFFFF', border: 'rgba(255,255,255,0.25)' },
};

export async function postJson(url: string, body: object) {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error ?? 'Something went wrong. Please try again.');
  return json;
}
