import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { listJuniorsForParent } from '@/lib/mobile/club-data';
import { MyJuniorsView } from '@/components/parent/MyJuniorsView';

export const metadata: Metadata = { title: 'My Juniors' };

export default async function MyJuniorsPage() {
  const user = await requireUser();
  const juniors = await listJuniorsForParent(user.id);
  return <MyJuniorsView juniors={juniors} />;
}
