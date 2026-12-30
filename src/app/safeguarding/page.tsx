import type { Metadata } from 'next';
import { PublicShell } from '@/components/public';
import { SafeguardingView } from '@/components/public/pages/system/SafeguardingView';

export const metadata: Metadata = { title: 'Safeguarding', description: 'Built for juniors first. Safeguarding is on by default and always free for parents and clubs.' };

export default function Page() {
  return <PublicShell flush><SafeguardingView /></PublicShell>;
}
