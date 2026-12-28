import type { Metadata } from 'next';
import { PublicShell } from '@/components/public/PublicShell';
import { AboutPage } from '@/components/public/info/InfoPages';
import { ABOUT } from '@/components/public/info/copy';

export const metadata: Metadata = { title: { absolute: ABOUT.metaTitle }, description: ABOUT.metaDescription };
export default function Page() { return <PublicShell page="about" current="about" accent="#C6FF1A"><AboutPage /></PublicShell>; }
