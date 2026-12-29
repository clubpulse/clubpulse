import type { Metadata } from 'next';
import { PublicShell } from '@/components/public';
import { FaqView } from '@/components/public/pages/system/FaqView';

export const metadata: Metadata = { title: 'FAQ', description: 'Answers on sign-up, filming and 3D analysis, safeguarding, pricing, Club 20% savings, Scores and coaching.' };

export default function Page() {
  return <PublicShell><FaqView /></PublicShell>;
}
