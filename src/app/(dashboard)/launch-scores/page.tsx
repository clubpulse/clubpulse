import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { launchScoresScreenFor } from '@/lib/scores/launch-screen';
import { isParked } from '@/lib/nav/menu';
import { LaunchScoresView } from '@/components/home/LaunchScoresView';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Scores' };

export default async function LaunchScoresPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const data = await launchScoresScreenFor(user.id, supabase);
  return <LaunchScoresView data={data} kitDiscountsOpen={!isParked('/kit-discounts')} />;
}
