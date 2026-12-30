import type { CSSProperties } from 'react';
import type { PillTone } from '@/lib/academy/plan-status';

export const card: CSSProperties = { background: '#ffffff', border: '1px solid rgba(16,18,17,0.18)', borderRadius: 0, padding: 16 };
export const label: CSSProperties = { display: 'grid', gap: 6, fontSize: 13, fontWeight: 700, color: '#3d4440' };
export const field: CSSProperties = { width: '100%', minHeight: 48, boxSizing: 'border-box', borderRadius: 4, border: '1px solid rgba(16,18,17,0.18)', background: '#ffffff', color: '#101211', fontSize: 16, padding: '0 14px', font: 'inherit' };
export const area: CSSProperties = { ...field, minHeight: 88, padding: 12, resize: 'vertical' };
export const primary: CSSProperties = { minHeight: 48, borderRadius: 4, border: 0, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, fontSize: 16, padding: '0 20px', cursor: 'pointer' };
export const quiet: CSSProperties = { minHeight: 48, borderRadius: 4, border: '1px solid rgba(16,18,17,0.18)', background: 'transparent', color: '#101211', fontWeight: 700, fontSize: 16, padding: '0 20px', cursor: 'pointer' };
export const note: CSSProperties = { margin: 0, fontSize: 14, lineHeight: 1.5, color: '#3d4440' };

export const TONES: Record<PillTone, { bg: string; fg: string; border: string }> = {
  lime: { bg: 'rgba(198,255,26,0.22)', fg: '#10251E', border: 'rgba(16,37,30,0.35)' },
  cream: { bg: '#F0E2BE', fg: '#0A1024', border: 'rgba(16,18,17,0.18)' },
  pink: { bg: 'rgba(248,80,154,0.14)', fg: '#9D174D', border: 'rgba(157,23,77,0.35)' },
  plain: { bg: '#F5F4EF', fg: '#101211', border: 'rgba(16,18,17,0.18)' },
};

export async function postJson(url: string, body: object) {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error ?? 'Something went wrong. Please try again.');
  return json;
}
