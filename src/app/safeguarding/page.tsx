import type { Metadata } from 'next';
import { SafeguardingV6 } from '@/components/v6/PagesV6';

export const metadata: Metadata = { title: 'Safeguarding', description: 'Built for juniors first. Safeguarding is on by default and always free for parents and clubs.' };

export default function Page() {
  return <SafeguardingV6 />;
}
