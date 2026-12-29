import type { Metadata } from 'next';
import { PublicShell } from '@/components/public';
import { OurStoryView } from '@/components/public/pages/system/OurStoryView';

export const metadata: Metadata = {
  title: 'Our story',
  description: 'Why we built SHIFTUP: four pillars to help every grassroots cricketer get better, and a dashboard for the club behind them.',
};

export default function Page() {
  return <PublicShell flush><OurStoryView /></PublicShell>;
}
