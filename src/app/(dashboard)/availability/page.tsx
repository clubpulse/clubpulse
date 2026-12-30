import { requireUser } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { getMyFixtures } from '@/lib/actions/availability';
import { getSelectorClubId } from '@/lib/actions/xi-selection';
import { FixturesView } from '@/components/availability/FixturesView';

export default async function AvailabilityPage() {
  const user = await requireUser();
  const supabase = await createClient();

  // Find the user's active club membership
  const { data: membership } = await supabase
    .from('club_members')
    .select('club_id, clubs(name)')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .limit(1)
    .single();

  if (!membership) return <FixturesView noClub fixtures={[]} canSelect={false} />;

  const clubName = (membership.clubs as unknown as { name: string } | null)?.name ?? 'Your Club';
  const fixtures = await getMyFixtures(membership.club_id);
  const canSelect = !!(await getSelectorClubId(user.id));

  return <FixturesView clubName={clubName} fixtures={fixtures} canSelect={canSelect} />;
}
