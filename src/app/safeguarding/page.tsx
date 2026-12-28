import type { Metadata } from 'next';
import { PublicShell } from '@/components/public/PublicShell';
import { SafeguardingPage } from '@/components/public/safeguarding/SafeguardingPage';
import { SAFEGUARDING } from '@/components/public/safeguarding/copy';

export const metadata: Metadata = { title: { absolute: SAFEGUARDING.metaTitle }, description: SAFEGUARDING.metaDescription };

export default function Page() {
  return <PublicShell page="safeguarding" current="safeguarding" accent="#F0E2BE"><SafeguardingPage /></PublicShell>;
}
