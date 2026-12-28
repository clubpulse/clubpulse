import type { Metadata } from 'next';
import { OurStoryPage } from '@/components/features/LegacyPages';

export const metadata: Metadata = {
  title: 'Our story',
  description: 'Why we built SHIFTUP: four pillars to help every grassroots cricketer get better, and a dashboard for the club behind them.',
};

export default function Page() {
  return <OurStoryPage />;
}
