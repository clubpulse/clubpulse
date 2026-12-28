import type { Metadata } from 'next';
import { AboutPage } from '@/components/features/LegacyPages';

export const metadata: Metadata = {
  title: 'About',
  description: 'SHIFTUP helps every grassroots cricketer get better through Player Analysis, Community, Wellness and Academy, with a dashboard for their club.',
};

export default function Page() {
  return <AboutPage />;
}
