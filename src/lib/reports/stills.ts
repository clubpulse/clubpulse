// Phase stills saved with an analysis. Paths and timestamps live on result_json so older rows stay readable.

export const STILLS_BUCKET = 'analysis-stills';

export const STILL_KEYS = ['stance', 'lift', 'contact', 'runup', 'backfoot', 'frontfoot', 'release', 'follow'] as const;
export type StillKey = (typeof STILL_KEYS)[number];

export type SavedStills = {
  contactKind?: 'ball' | 'estimated' | null;
  times?: Partial<Record<StillKey, number>>;
} & Partial<Record<StillKey, string | null>>;

const pathOf = (v: unknown) => (typeof v === 'string' && v && !v.includes('..') && !v.startsWith('/') ? v : null);

export function stillsOf(json: unknown): SavedStills | null {
  if (!json || typeof json !== 'object') return null;
  const s = (json as { stills?: unknown }).stills;
  if (!s || typeof s !== 'object') return null;
  const o = s as Record<string, unknown>;
  const timesRaw = o.times && typeof o.times === 'object' ? (o.times as Record<string, unknown>) : {};
  const times: Partial<Record<StillKey, number>> = {};
  const out: SavedStills = {
    contactKind: o.contactKind === 'ball' || o.contactKind === 'estimated' ? o.contactKind : null,
    times,
  };
  let any = false;
  for (const key of STILL_KEYS) {
    const p = pathOf(o[key]);
    out[key] = p;
    if (p) any = true;
    if (typeof timesRaw[key] === 'number' && Number.isFinite(timesRaw[key])) times[key] = timesRaw[key] as number;
  }
  return any || Object.keys(times).length ? out : null;
}

export function contactLabel(kind: SavedStills['contactKind']): string {
  return kind === 'ball' ? 'Ball on bat' : 'At contact (estimated)';
}

export function stillPath(userId: string, analysisId: string, key: StillKey): string {
  return `${userId}/${analysisId}/${key}.jpg`;
}

export function phaseLabel(key: StillKey, contactKind?: SavedStills['contactKind']): string {
  if (key === 'contact') return contactLabel(contactKind);
  const labels: Record<StillKey, string> = {
    stance: 'Stance', lift: 'Bat-lift', contact: 'Contact',
    runup: 'Run-up', backfoot: 'Back-foot contact', frontfoot: 'Front-foot landing',
    release: 'Release', follow: 'Follow-through',
  };
  return labels[key];
}

export function keyPhaseFor(mode: string | null | undefined): StillKey {
  return mode === 'bowling' ? 'release' : 'contact';
}

export const STILLS_MISSING = 'Stills not available for this older clip.';
