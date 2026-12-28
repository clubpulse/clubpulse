import type { Metadata } from 'next';
import { PublicShell } from '@/components/public/PublicShell';
import { FaqPage } from '@/components/public/faq/FaqPage';
import { FAQ } from '@/components/public/faq/copy';

export const metadata: Metadata = { title: { absolute: FAQ.metaTitle }, description: FAQ.metaDescription };

export default function Page() {
  return <PublicShell page="faq" current="faq" accent="#C6FF1A"><FaqPage /></PublicShell>;
}
