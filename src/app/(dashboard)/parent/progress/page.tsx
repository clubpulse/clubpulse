import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { cardStyle } from '@/components/community/ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Progress' };

type Kid = { id: string; first_name: string; last_name: string; linked_user_id: string | null };

// Parent Progress: technique marks and clips only. Nothing from Wellness is read here, not even a count:
// no check-ins, no soreness, no recovery, no mood. That data is the young person's own.
export default async function ParentProgress() {
  const user = await requireUser();
  const admin = createAdminClient();
  const { data: links } = await admin.from('parent_child_links').select('child_profiles ( id, first_name, last_name, linked_user_id )').eq('parent_id', user.id).not('verified_at', 'is', null);
  const kids: Kid[] = (links ?? []).flatMap((l) => {
    const c = (Array.isArray(l.child_profiles) ? l.child_profiles[0] : l.child_profiles) as Kid | null;
    return c ? [c] : [];
  });
  const marks = new Map<string, { created_at: string; overall: number | null }[]>();
  const ids = kids.flatMap((k) => (k.linked_user_id ? [k.linked_user_id] : []));
  if (ids.length) {
    const { data } = await admin.from('analysis_results').select('user_id, created_at, result_json').in('user_id', ids).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(60);
    for (const r of (data ?? []) as Array<{ user_id: string; created_at: string; result_json: { overall?: number } | null }>) {
      const list = marks.get(r.user_id) ?? [];
      list.push({ created_at: r.created_at, overall: typeof r.result_json?.overall === 'number' ? r.result_json.overall : null });
      marks.set(r.user_id, list);
    }
  }
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: "'Inter', sans-serif" }}>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 32, letterSpacing: '-0.03em', margin: '8px 0' }}>Progress</h1>
      <p style={{ marginTop: 0, opacity: 0.75 }}>Technique clips and marks. Wellbeing check-ins and recovery stay private to your child.</p>
      {kids.length === 0 ? <div style={cardStyle}><p style={{ margin: 0 }}>No linked juniors yet. <Link href="/parent/juniors/new" style={{ color: '#C6FF1A' }}>Add a junior</Link>.</p></div> : null}
      {kids.map((k) => {
        const list = (k.linked_user_id && marks.get(k.linked_user_id)) || [];
        const latest = list.find((m) => m.overall !== null);
        return (
          <div key={k.id} style={{ ...cardStyle, marginBottom: 12 }}>
            <strong>{`${k.first_name} ${k.last_name}`.trim()}</strong>
            {latest ? (
              <p style={{ margin: '6px 0 0' }}>Latest technique mark {latest.overall}. {list.length} {list.length === 1 ? 'clip' : 'clips'} analysed.</p>
            ) : (
              <p style={{ margin: '6px 0 0', opacity: 0.8 }}>No clips yet. Marks appear after the first analysed clip.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
