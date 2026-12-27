import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { XiFantasyEmbed } from '@/components/community/XiFantasyEmbed';
import { launchXiForUser } from '@/lib/xi/launch';

export const metadata: Metadata = { title: 'The XI Fantasy' };
export const dynamic = 'force-dynamic';

export default async function CommunityFantasyPage() {
  if (process.env.NEXT_PUBLIC_SHOW_XI_FANTASY !== 'true') redirect('/community');
  const user = await requireUser();
  const launched = await launchXiForUser(user, { embed: true });
  if (!launched.ok && launched.status === 403) redirect('/community');
  return <XiFantasyEmbed launchUrl={launched.ok ? launched.url : null} unavailable={launched.ok ? null : launched.error} />;
}
