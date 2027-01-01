import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { Note, PageTitle } from '@/components/app/blocks';
import { DownloadReportButton } from '@/components/reports/DownloadReportButton';
import { PARENT_PROGRESS_NOTE } from '@/lib/wellness/privacy-copy';

export const metadata: Metadata = { title: 'Progress' };

type Kid = { id: string; first_name: string; last_name: string; linked_user_id: string | null };

// Parent Progress: technique marks and clips only. Nothing from Wellness is read here, not even a count:
// no check-ins, no soreness, no recovery, no mood. A verified parent downloads the Wellness summary from My Routine.
export default async function ParentProgress() {
  const user = await requireUser();
  const admin = createAdminClient();
  const { data: links } = await admin.from('parent_child_links').select('child_profiles ( id, first_name, last_name, linked_user_id )').eq('parent_id', user.id).not('verified_at', 'is', null);
  const kids: Kid[] = (links ?? []).flatMap((l) => {
    const c = (Array.isArray(l.child_profiles) ? l.child_profiles[0] : l.child_profiles) as Kid | null;
    return c ? [c] : [];
  });
  const marks = new Map<string, { id: string; created_at: string; overall: number | null; session_id: string | null }[]>();
  const ids = kids.flatMap((k) => (k.linked_user_id ? [k.linked_user_id] : []));
  if (ids.length) {
    const { data } = await admin.from('analysis_results').select('id, user_id, created_at, result_json, session_id').in('user_id', ids).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(60);
    for (const r of (data ?? []) as Array<{ id: string; user_id: string; created_at: string; session_id: string | null; result_json: { overall?: number } | null }>) {
      const list = marks.get(r.user_id) ?? [];
      list.push({ id: r.id, created_at: r.created_at, overall: typeof r.result_json?.overall === 'number' ? r.result_json.overall : null, session_id: r.session_id });
      marks.set(r.user_id, list);
    }
  }
  return (
    <div style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <PageTitle>Progress</PageTitle>
      <Note>{PARENT_PROGRESS_NOTE}</Note>
      {kids.length === 0 && <Note>No linked juniors yet. <Link href="/parent/juniors/new" style={{ color: '#C6FF1A', fontWeight: 700 }}>Add a junior</Link>.</Note>}
      {kids.map((k) => {
        const list = (k.linked_user_id && marks.get(k.linked_user_id)) || [];
        const latest = list.find((m) => m.overall !== null);
        return (
          <div key={k.id} className="app-card" style={{ border: '1px solid rgba(96,165,250,0.35)', borderRadius: 16, padding: 16, gap: 6 }}>
            <span className="app-eyebrow" style={{ color: '#60A5FA' }}>{`${k.first_name} ${k.last_name}`.trim()}</span>
            {latest ? (
              <>
                <span style={{ fontSize: 15, fontWeight: 600 }}>Latest technique mark {latest.overall}</span>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>{list.length} {list.length === 1 ? 'clip' : 'clips'} analysed.</span>
              </>
            ) : (
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>No clips yet. Marks appear after the first analysed clip.</span>
            )}
            {k.linked_user_id && <DownloadReportButton href={`/api/reports/parent?child=${encodeURIComponent(k.id)}`} filename="shiftup-parent.pdf" />}
            {k.linked_user_id && list[0] && (
              <Link href={`/parent/progress/${k.id}/session/${list[0].session_id ?? `r-${list[0].id}`}`} style={{ color: '#C6FF1A', fontWeight: 700 }}>Latest session progress</Link>
            )}
          </div>
        );
      })}
    </div>
  );
}
