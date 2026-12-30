import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { getSelectionGrid, getSelectorClubId } from '@/lib/actions/xi-selection';
import { SquadView } from '@/components/availability/FixturesView';

// Club admins and coaches pick the playing XI here from the availability grid.
export default async function TeamSelectionPage() {
  const user = await requireUser();
  const clubId = await getSelectorClubId(user.id);
  if (!clubId) redirect('/availability');
  const rows = await getSelectionGrid(clubId);

  return <SquadView rows={rows} />;
}
