// Phase stills saved with a batting analysis. Paths live on result_json so older rows stay readable.

export const STILLS_BUCKET = 'analysis-stills';

export type SavedStills = {
  stance?: string | null;
  lift?: string | null;
  contact?: string | null;
  contactKind?: 'ball' | 'estimated' | null;
};

export function stillsOf(json: unknown): SavedStills | null {
  if (!json || typeof json !== 'object') return null;
  const s = (json as { stills?: unknown }).stills;
  if (!s || typeof s !== 'object') return null;
  const o = s as Record<string, unknown>;
  const path = (v: unknown) => (typeof v === 'string' && v && !v.includes('..') && !v.startsWith('/') ? v : null);
  return {
    stance: path(o.stance),
    lift: path(o.lift),
    contact: path(o.contact),
    contactKind: o.contactKind === 'ball' || o.contactKind === 'estimated' ? o.contactKind : null,
  };
}

export function contactLabel(kind: SavedStills['contactKind']): string {
  return kind === 'ball' ? 'Ball on bat' : 'At contact (estimated)';
}

export function stillPath(userId: string, analysisId: string, key: 'stance' | 'lift' | 'contact'): string {
  return `${userId}/${analysisId}/${key}.jpg`;
}
