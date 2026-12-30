import type { Metadata } from 'next';
import { PublicShell } from '@/components/public';
import { GetStartedView } from '@/components/public/pages/system/GetStartedView';

export const metadata: Metadata = {
  title: 'Get started',
  description: 'Register your club with SHIFTUP, or join as a player.',
};

export default function GetStartedPage() {
  return <PublicShell><GetStartedView /></PublicShell>;
}
