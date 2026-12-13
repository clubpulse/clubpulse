import type { Metadata } from 'next';
import HomeV6 from '@/components/v6/HomeV6';

export const metadata: Metadata = {
  title: 'SHIFTUP: From Grassroots to Greatness',
  description: 'Analysis, learning, wellbeing and community in one connected platform. Film one net session, get one clear fix. Free to start.',
};

export default function HomePage() {
  return <HomeV6 />;
}
