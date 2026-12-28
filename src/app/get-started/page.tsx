import type { Metadata } from 'next';
import { PublicShell } from '@/components/public/PublicShell';
import { GetStartedPage } from '@/components/public/info/InfoPages';
import { START } from '@/components/public/info/copy';

export const metadata: Metadata = { title: { absolute: START.metaTitle }, description: START.metaDescription };
export default function Page() { return <PublicShell page="get-started" current="get-started" accent="#C6FF1A"><GetStartedPage /></PublicShell>; }
