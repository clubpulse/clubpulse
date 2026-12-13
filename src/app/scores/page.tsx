import type { Metadata } from 'next';
import { ScoresV6 } from '@/components/v6/PagesV6';

export const metadata: Metadata = { title: 'Scores', description: 'Players, Coaches and Parents earn Scores through everyday cricket activity. 500 Scores = £1.' };

export default function Page() {
  return <ScoresV6 />;
}
