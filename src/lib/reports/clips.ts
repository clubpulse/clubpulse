// Turns saved analysis rows into the clip shape the report builders use. Pure.

import type { SavedAnalysis } from '@/lib/analysis/compare';
import { oneFixOf } from '@/lib/coach/simple-read';
import type { ProgressClip } from './session-progress';

type Row = {
  id: string;
  created_at: string;
  analysis_type?: string | null;
  session_id?: string | null;
  result_json?: unknown;
  coaching_paragraph?: string | null;
};

export function clipFromRow(row: Row): ProgressClip | null {
  const r = row.result_json && typeof row.result_json === 'object' ? (row.result_json as Partial<SavedAnalysis> & { speed_kph?: number }) : null;
  if (!r || typeof r.mode !== 'string' || typeof r.overall !== 'number' || !Array.isArray(r.metrics)) return null;
  return {
    id: row.id,
    mode: r.mode,
    view: r.view,
    shotType: r.shotType ?? null,
    overall: r.overall,
    metrics: r.metrics,
    createdAt: row.created_at,
    sessionId: row.session_id ?? null,
    oneFix: oneFixOf(row),
    coaching_paragraph: row.coaching_paragraph ?? null,
    result_json: row.result_json,
  };
}

export function clipsFromRows(rows: Row[]): ProgressClip[] {
  return rows.map(clipFromRow).filter((c): c is ProgressClip => !!c);
}
