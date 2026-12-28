import type { Metadata } from 'next';
import { PublicShell } from '@/components/public/PublicShell';
import { ScoresPage } from '@/components/public/scores/ScoresPage';
import { SCORES } from '@/components/public/scores/copy';

export const metadata: Metadata = { title: { absolute: SCORES.metaTitle }, description: SCORES.metaDescription };

export default function Page() {
  return <PublicShell page="scores" current="scores" accent="#C6FF1A"><ScoresPage /></PublicShell>;
}
