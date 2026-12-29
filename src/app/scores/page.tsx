import type { Metadata } from 'next';
import { ScoresPage } from '@/components/features/SupportPages';

export const metadata: Metadata = { title: 'Scores', description: 'Players, Coaches and Parents earn Scores through everyday cricket activity. 100 Scores = £1.' };

export default function Page() {
  return <ScoresPage />;
}
