import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ageOn } from '@/lib/community/age';
import { bandForAge } from '@/lib/wellness/fitness';
import { FITNESS_NEEDS_QUALIFIED_COACH_REVIEW } from '@/lib/wellness/fitness';
import { FitnessBrowser } from '@/components/wellness/FitnessBrowser';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Fitness basics' };

export default async function FitnessPage() {
  const user = await requireUser();
  const { data } = await createAdminClient().from('profiles').select('date_of_birth').eq('id', user.id).maybeSingle();
  const band = bandForAge(ageOn((data?.date_of_birth as string | null) ?? null));
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: "'Inter', sans-serif" }}>
      <p><Link href="/wellness">← Wellness</Link></p>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}>Fitness basics</h1>
      <p>Simple strength, mobility and speed. One age group at a time.</p>
      {FITNESS_NEEDS_QUALIFIED_COACH_REVIEW && (
        <p style={{ padding: 12, borderRadius: 12, border: '1px solid rgba(239,200,74,0.35)', background: 'rgba(239,200,74,0.08)' }}>
          A qualified coach reviews this before it is used with a group.
        </p>
      )}
      <FitnessBrowser initial={band} />
    </div>
  );
}
