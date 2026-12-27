import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { fetchProfile } from '@/lib/profile/service';
import { communityOpen, getFeed } from '@/lib/community/service';
import { SCOPES, type Scope } from '@/lib/community/rules';
import { ComingSoon } from '@/components/community/ComingSoon';
import { Feed } from '@/components/community/Feed';

export const metadata: Metadata = { title: 'Community feed' };

export default async function FeedPage({ searchParams }: { searchParams: Promise<{ scope?: string }> }) {
  const user = await requireUser();
  // Coming soon only. Do not load or post to the feed while the network is closed.
  if (!communityOpen()) return <ComingSoon kind="feed" />;
  const sp = (await searchParams).scope;
  const scope: Scope = (SCOPES as readonly string[]).includes(sp ?? '') ? (sp as Scope) : 'club';
  const [r, profile] = await Promise.all([getFeed(user.id, scope), fetchProfile(await createClient(), user.id)]);
  const viewerName = profile.success ? (profile.data.display_name || profile.data.full_name || 'You') : 'You';
  return r.success ? <Feed posts={r.data.posts} scope={r.data.scope} canFilter={r.data.canFilter} viewerName={viewerName} /> : <p>{r.error}</p>;
}
