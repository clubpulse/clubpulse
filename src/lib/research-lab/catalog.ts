import 'server-only';
import { MODEL_IDS, RESEARCH_BUCKET, CATALOG_PATH, isValidClipId, type Catalog, type CatalogClip, type ModelId } from './assets';
import { createAdminClient } from '@/lib/supabase/admin';

const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Checks the catalog's shape and returns a clean copy, or null if anything is off. */
export function parseCatalog(raw: unknown): Catalog | null {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { clips?: unknown }).clips)) return null;
  const clips: CatalogClip[] = [];
  const seen = new Set<string>();
  for (const c of (raw as { clips: unknown[] }).clips) {
    if (!c || typeof c !== 'object') return null;
    const o = c as Record<string, unknown>;
    if (!isValidClipId(o.id) || seen.has(o.id)) return null;
    if (!isStr(o.title) || !isStr(o.discipline) || !isStr(o.view) || !isStr(o.player) || !isStr(o.credit) || !isNum(o.order)) return null;
    if (!Array.isArray(o.models) || !o.models.every((m) => (MODEL_IDS as readonly unknown[]).includes(m)) || new Set(o.models).size !== o.models.length) return null;
    if (o.viewNote !== undefined && typeof o.viewNote !== 'string') return null;
    if (o.eventLabel !== undefined && typeof o.eventLabel !== 'string') return null;
    if (o.modelNotes !== undefined && (typeof o.modelNotes !== 'object' || o.modelNotes === null || Array.isArray(o.modelNotes))) return null;
    seen.add(o.id);
    clips.push({
      id: o.id, title: o.title, discipline: o.discipline, view: o.view, player: o.player, credit: o.credit, order: o.order,
      models: o.models as ModelId[],
      ...(o.viewNote ? { viewNote: o.viewNote } : {}),
      ...(o.eventLabel ? { eventLabel: o.eventLabel } : {}),
      ...(o.modelNotes ? { modelNotes: o.modelNotes as Record<string, string> } : {}),
      ...(isNum(o.frames) ? { frames: o.frames } : {}),
      ...(isNum(o.fps) ? { fps: o.fps } : {}),
    });
  }
  const r = raw as { private?: unknown; mark?: unknown };
  return { ...(typeof r.private === 'boolean' ? { private: r.private } : {}), ...(typeof r.mark === 'string' ? { mark: r.mark } : {}), clips };
}

/** Downloads catalog.json from the private bucket with the service role. Null if it is missing or malformed. */
export async function loadCatalog(): Promise<Catalog | null> {
  try {
    const { data, error } = await createAdminClient().storage.from(RESEARCH_BUCKET).download(CATALOG_PATH);
    if (error || !data) return null;
    return parseCatalog(JSON.parse(await data.text()));
  } catch {
    return null;
  }
}
