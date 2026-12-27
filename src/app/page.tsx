import type { Metadata } from 'next';
import HomeV6 from '@/components/v6/HomeV6';

export const metadata: Metadata = {
  title: 'SHIFTUP: From Grassroots to Greatness',
  description: 'Cricket video analysis, training drills, readiness check-ins and Scores in one app. Built for every level of cricket. Free to start.',
};

export default function HomePage() {
  return <HomeV6 />;
}
