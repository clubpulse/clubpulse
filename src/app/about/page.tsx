import type { Metadata } from 'next';
import { PublicShell } from '@/components/public';
import { AboutView } from '@/components/public/pages/system/AboutView';

export const metadata: Metadata = {
  title: 'About',
  description: 'SHIFTUP helps every grassroots cricketer get better through Player Analysis, Community, Wellness and Academy, with a dashboard for their club.',
};

export default function Page() {
  return <PublicShell flush><AboutView /></PublicShell>;
}
