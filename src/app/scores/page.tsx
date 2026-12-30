import type { Metadata } from 'next';
import { PublicShell } from '@/components/public';
import { ScoresPage } from '@/components/public/pages/scores/ScoresPage';

export const metadata: Metadata = { title: 'Scores', description: 'Players earn Scores for clips, lessons, Net Challenges and training streaks; coaches and parents earn them too. 100 Scores = £1.' };

export default function Page() {
  return <PublicShell flush><ScoresPage /></PublicShell>;
}
