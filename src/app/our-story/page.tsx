import type { Metadata } from 'next';
import { PublicShell } from '@/components/public/PublicShell';
import { StoryPage } from '@/components/public/info/InfoPages';
import { STORY } from '@/components/public/info/copy';

export const metadata: Metadata = { title: { absolute: STORY.metaTitle }, description: STORY.metaDescription };
export default function Page() { return <PublicShell page="our-story" current="our-story" accent="#F0E2BE"><StoryPage /></PublicShell>; }
