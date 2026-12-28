import type { Metadata } from 'next';
import { FaqPage } from '@/components/features/SupportPages';

export const metadata: Metadata = { title: 'FAQ', description: 'Answers on sign-up, filming and 3D analysis, safeguarding, pricing, Club 20% savings, Scores and coaching.' };

export default function Page() {
  return <FaqPage />;
}
