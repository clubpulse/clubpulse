import type { Metadata } from 'next';
import { SafeguardingPage } from '@/components/features/SupportPages';

export const metadata: Metadata = { title: 'Safeguarding', description: 'Built for juniors first. Safeguarding is on by default and always free for parents and clubs.' };

export default function Page() {
  return <SafeguardingPage />;
}
