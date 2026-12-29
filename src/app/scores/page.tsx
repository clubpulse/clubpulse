import type { Metadata } from 'next';
import { PublicShell } from '@/components/public';
import { ScoresPage } from '@/components/public/pages/scores/ScoresPage';

export const metadata: Metadata = { title: 'Scores', description: 'Players, Coaches and Parents earn Scores through everyday cricket activity. 100 Scores = £1.' };

export default function Page() {
  return <PublicShell flush><ScoresPage /></PublicShell>;
}
