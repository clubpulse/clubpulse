import type { Metadata } from 'next';
import { FaqV6 } from '@/components/v6/PagesV6';

export const metadata: Metadata = { title: 'FAQ', description: 'Answers on sign-up, filming and 3D analysis, safeguarding, pricing, Club 20% savings, Scores and coaching.' };

export default function Page() {
  return <FaqV6 />;
}
