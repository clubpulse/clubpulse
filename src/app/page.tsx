import type { Metadata } from 'next';
import HomeV6 from '@/components/v6/HomeV6';

export const metadata: Metadata = {
  title: { absolute: 'ShiftUp | Cricket Analysis, Coaching & Development' },
  description: 'Analyse your cricket technique from video, follow structured training programmes and complete readiness check-ins. Built for every level of cricket. Free to start.',
};

export default function HomePage() {
  return <HomeV6 />;
}
