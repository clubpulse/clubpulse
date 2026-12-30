import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor } from '@/lib/account/lock';
import { coachHasValidDbs } from '@/lib/payments/checkout';
import { CoachProfileView } from '@/components/phase09b/CoachProfileView';
import { BookCoach } from '@/components/coach/BookCoach';

export const metadata: Metadata = { title: 'Coach profile' };

// id is the coach's user id. Only DBS-verified coaches have a bookable profile.
export default async function CoachProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const db = createAdminClient();
  if (!/^[0-9a-f-]{36}$/i.test(id) || !(await coachHasValidDbs(id))) notFound();
  const [{ data: profile }, { data: person }, { data: sheets }, lock] = await Promise.all([
    db.from('coach_profiles').select('bio, specialisations, experience_years, avg_rating, total_ratings').eq('user_id', id).eq('is_visible', true).limit(1).maybeSingle(),
    db.from('profiles').select('display_name, full_name').eq('id', id).maybeSingle(),
    db.from('coach_pricing_sheets').select('sheet_kind, price_pence, fee_mode').eq('coach_user_id', id),
    accountLockFor(db, user.id),
  ]);
  if (!profile) notFound();
  const by = (k: string) => sheets?.find((s) => s.sheet_kind === k);
  const list = [
    by('analysis') ? { kind: 'analysis_review' as const, title: 'Analysis review', blurb: 'An asynchronous review of your clip or 3D replay, with one clear coaching cue back.', pricePence: by('analysis')!.price_pence as number, mode: by('analysis')!.fee_mode as never } : null,
    by('one_to_one') ? { kind: 'one_to_one' as const, title: '1-to-1 coaching', blurb: 'A private coaching session with this coach.', pricePence: by('one_to_one')!.price_pence as number, mode: by('one_to_one')!.fee_mode as never } : null,
  ].filter((x): x is NonNullable<typeof x> => !!x);
  const name = person?.display_name || person?.full_name || 'Coach';

  return (
    <CoachProfileView
      name={name}
      bio={profile.bio as string | null}
      specialisations={profile.specialisations as string[] | null}
      experienceYears={profile.experience_years as number | null}
      avgRating={profile.avg_rating as number | null}
      totalRatings={profile.total_ratings as number | null}
    >
      <BookCoach coachId={id} sheets={list} canBook={!lock.junior && user.id !== id} canUseScores={!lock.junior} />
    </CoachProfileView>
  );
}
