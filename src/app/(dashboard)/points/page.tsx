import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { pointsTable } from '@/lib/club/home';
import { Glyph } from '@/components/icons/Glyph';
import { PointsView } from '@/components/phase09b/PointsView';

export const metadata: Metadata = { title: 'Points Table' };

export default async function PointsPage() {
  const user = await requireUser();
  const table = await pointsTable(user.id);
  return <PointsView table={table} icon={<Glyph e="trophy" size={28} />} />;
}
