// Backfill phase stills from a stored clip using saved phase timestamps.
// Usage: npx tsx scripts/reports/backfill-stills.ts [--dry-run] [user-id]
// Writes stills only when --write is passed. Refuses staging. Do not run this against production from this branch.
// Requires ffmpeg on PATH. A row without a stored clip or phase timestamps is skipped.

import { execFileSync } from 'child_process';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { createClient } from '@supabase/supabase-js';
import { replaySourceOf } from '../../src/lib/analysis/session-detail';
import { STILL_KEYS, STILLS_BUCKET, stillPath, stillsOf, type StillKey } from '../../src/lib/reports/stills';

const STAGING = 'setoryyizfqdfdpswpwl';
const PRODUCTION = 'nzdejcuvqpebmcqahups';

function timesOf(json: unknown): Partial<Record<StillKey, number>> {
  const saved = stillsOf(json);
  if (saved?.times && Object.keys(saved.times).length) return saved.times;
  const o = json && typeof json === 'object' ? (json as { phaseTimes?: unknown; stills?: { times?: unknown } }) : null;
  const raw = o?.phaseTimes && typeof o.phaseTimes === 'object' ? (o.phaseTimes as Record<string, unknown>) : {};
  const out: Partial<Record<StillKey, number>> = {};
  for (const key of STILL_KEYS) if (typeof raw[key] === 'number') out[key] = raw[key] as number;
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const dry = args.includes('--dry-run') || !write;
  const userId = args.find((a) => !a.startsWith('--'));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  if (!url || !key) {
    console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
    process.exit(1);
  }
  if (url.includes(STAGING)) {
    console.error('Refusing to run against staging.');
    process.exit(1);
  }
  if (url.includes(PRODUCTION) && write) {
    console.error('Refusing to write stills on production from this script. Re-run with --dry-run, or apply after review.');
    process.exit(1);
  }

  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  let query = admin.from('analysis_results').select('id, user_id, result_json').eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(200);
  if (userId) query = query.eq('user_id', userId);
  const { data, error } = await query;
  if (error) {
    console.error(error.message);
    process.exit(1);
  }

  let skipped = 0;
  let ready = 0;
  for (const row of (data ?? []) as Array<{ id: string; user_id: string; result_json: unknown }>) {
    const saved = stillsOf(row.result_json);
    if (saved && STILL_KEYS.some((k) => saved[k])) { skipped += 1; continue; }
    const times = timesOf(row.result_json);
    const { clipPath, clipUrl } = replaySourceOf(row.result_json);
    if (!Object.keys(times).length || (!clipPath && !clipUrl)) { skipped += 1; continue; }
    ready += 1;
    console.log(`${dry ? 'would backfill' : 'backfill'} ${row.id} phases ${Object.keys(times).join(',')}`);
    if (dry) continue;

    const dir = mkdtempSync(join(tmpdir(), 'stills-'));
    try {
      const local = join(dir, 'clip.mp4');
      if (clipPath) {
        const bucket = clipPath.includes('/') ? 'net-lab-clips' : 'session-videos';
        const file = await admin.storage.from(bucket).download(clipPath);
        if (!file.data) { skipped += 1; continue; }
        const { writeFileSync } = await import('fs');
        writeFileSync(local, Buffer.from(await file.data.arrayBuffer()));
      } else if (clipUrl) {
        execFileSync('ffmpeg', ['-y', '-i', clipUrl, '-c', 'copy', local], { stdio: 'ignore' });
      }
      const stills: Record<string, string | null> = { contactKind: 'estimated' };
      for (const key of STILL_KEYS) {
        const t = times[key];
        if (typeof t !== 'number') { stills[key] = null; continue; }
        const out = join(dir, `${key}.jpg`);
        execFileSync('ffmpeg', ['-y', '-ss', String(t), '-i', local, '-frames:v', '1', '-q:v', '4', out], { stdio: 'ignore' });
        const jpeg = readFileSync(out);
        const path = stillPath(row.user_id, row.id, key);
        const up = await admin.storage.from(STILLS_BUCKET).upload(path, jpeg, { contentType: 'image/jpeg', upsert: true });
        stills[key] = up.error ? null : path;
      }
      const json = row.result_json && typeof row.result_json === 'object' ? { ...(row.result_json as object), stills: { ...stills, times } } : { stills: { ...stills, times } };
      await admin.from('analysis_results').update({ result_json: json }).eq('id', row.id);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  console.log(`Ready ${ready}, skipped ${skipped}, dry-run ${dry}.`);
}

void main();
