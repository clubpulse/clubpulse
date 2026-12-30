// Render every applicable PDF for one user id into a local folder, using the same builders as the app.
// Usage: npx tsx scripts/reports/render-for-user.ts <user-id> [out-dir]
// Reads production only. Refuses the staging project. Do not commit the output folder.

import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { createClient } from '@supabase/supabase-js';
import { renderReportPdf } from '../../src/lib/reports/document';
import { analysisReport, netLabReport, parentReport, progressReport, squadReport } from '../../src/lib/reports/builders';
import { clipsFromRows } from '../../src/lib/reports/clips';
import { sessionProgressOf, sessionProgressReport } from '../../src/lib/reports/session-progress';
import { oneFixOf } from '../../src/lib/coach/simple-read';

const STAGING = 'setoryyizfqdfdpswpwl';
const PRODUCTION = 'nzdejcuvqpebmcqahups';

async function main() {
  const userId = process.argv[2];
  const outDir = process.argv[3] ?? join(process.cwd(), 'tmp', 'reports', userId ?? 'unknown');
  if (!userId) {
    console.error('Usage: npx tsx scripts/reports/render-for-user.ts <user-id> [out-dir]');
    process.exit(1);
  }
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
  if (!url.includes(PRODUCTION)) {
    console.error('This script reads production only.');
    process.exit(1);
  }

  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  mkdirSync(outDir, { recursive: true });

  const { data: profile } = await admin.from('profiles').select('full_name, display_name').eq('id', userId).maybeSingle();
  const name = (profile?.display_name as string | null) || (profile?.full_name as string | null) || 'Player';

  const { data: pose } = await admin.from('analysis_results').select('id, created_at, result_json, coaching_paragraph, session_id').eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(80);
  const clips = clipsFromRows((pose ?? []) as Array<{ id: string; created_at: string; result_json: unknown; coaching_paragraph: string | null; session_id?: string | null }>);

  const write = async (filename: string, doc: Parameters<typeof renderReportPdf>[0]) => {
    writeFileSync(join(outDir, filename), await renderReportPdf(doc));
    console.log(filename);
  };

  await write('progress.pdf', progressReport({ playerName: name, clips }));
  if (clips[0]) {
    const latest = (pose ?? [])[0] as { id: string; created_at: string; result_json: { mode?: string; view?: string; shotType?: string; overall?: number; speed_kph?: number } | null; coaching_paragraph: string | null };
    await write('analysis.pdf', analysisReport({
      playerName: name,
      createdAt: latest.created_at,
      mode: latest.result_json?.mode ?? null,
      view: latest.result_json?.view ?? null,
      shot: latest.result_json?.shotType ?? null,
      overall: latest.result_json?.overall ?? null,
      speedKph: typeof latest.result_json?.speed_kph === 'number' ? latest.result_json.speed_kph : null,
      oneFix: oneFixOf(latest),
      metrics: [],
      coachNotes: [],
      stills: [],
      stillsSaved: false,
    }));
    await write('session-progress.pdf', sessionProgressReport({ playerName: name, progress: sessionProgressOf(clips, clips[0].id) }));
  } else {
    await write('analysis.pdf', analysisReport({
      playerName: name, createdAt: new Date().toISOString(), mode: null, view: null, shot: null, overall: null, speedKph: null,
      oneFix: null, metrics: [], coachNotes: [], stills: [], stillsSaved: false,
    }));
    await write('session-progress.pdf', sessionProgressReport({ playerName: name, progress: null }));
  }

  const { data: net } = await admin.from('net_lab_sessions').select('id').eq('user_id', userId).order('started_at', { ascending: false }).limit(1);
  if (net?.[0]) {
    const { readSession } = await import('../../src/lib/net-lab/service');
    const session = await readSession(admin, userId, (net[0] as { id: string }).id);
    await write('net-lab.pdf', netLabReport({ playerName: name, session: session.ok ? session.data.session : null }));
  } else {
    await write('net-lab.pdf', netLabReport({ playerName: name, session: null }));
  }

  const { data: coach } = await admin.from('coach_profiles').select('id').eq('user_id', userId).limit(1);
  if ((coach ?? []).length) {
    await write('squad.pdf', squadReport({ coachName: name, rows: [] }));
  }

  const { data: links } = await admin.from('parent_child_links').select('child_profiles ( first_name, linked_user_id )').eq('parent_id', userId).not('verified_at', 'is', null);
  for (const link of links ?? []) {
    const child = (Array.isArray(link.child_profiles) ? link.child_profiles[0] : link.child_profiles) as { first_name: string; linked_user_id: string | null } | null;
    if (!child?.linked_user_id) continue;
    const { data: childRows } = await admin.from('analysis_results').select('id, created_at, result_json, coaching_paragraph, session_id').eq('user_id', child.linked_user_id).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(80);
    const childClips = clipsFromRows((childRows ?? []) as Array<{ id: string; created_at: string; result_json: unknown; coaching_paragraph: string | null }>);
    await write(`parent-${child.first_name}.pdf`, parentReport({ childFirstName: child.first_name, clips: childClips, latestFix: childClips[0]?.oneFix ?? null }));
  }

  console.log(`Wrote reports to ${outDir}`);
}

void main();
