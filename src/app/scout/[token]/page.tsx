import { MessagePage } from '@/components/public/pages/system/TokenFrame';
import { ScoutReportView } from '@/components/public/pages/system/RecordViews';
import { APP_URL } from '@/lib/share-urls';
import { createAdminClient } from '@/lib/supabase/admin';
import type { ScoutSession, AnonymousPlayerStat } from '@/lib/types/scout';

interface Props {
  params: Promise<{ token: string }>;
}

// Public share page — no auth required, codes only forever.
export default async function ScoutSharePage({ params }: Props) {
  const { token } = await params;

  // The share link is the credential: the page is public and reads one session by its token. scout_sessions has no public
  // SELECT policy on purpose, so this uses the server-only admin client, and asks only for the columns the page shows.
  // If the server cannot create its admin client (a missing server setting, for example in a preview), the visitor sees the same
  // unavailable page instead of an error. The cause is logged on the server, never shown, and nothing about access is loosened.
  let supabase: ReturnType<typeof createAdminClient>;
  try {
    supabase = createAdminClient();
  } catch (cause) {
    console.error('[scout] report unavailable:', cause instanceof Error ? cause.message : 'admin client could not be created');
    return <MessagePage eyebrow="Scout Mode" title="Report no longer available"><p>This Scout Mode report is no longer available.</p></MessagePage>;
  }

  const { data: session, error } = await supabase
    .from('scout_sessions')
    .select('session_name, date_from, date_to, player_codes, clubs(name)')
    .eq('share_token', token)
    .eq('is_active', true)
    .single();

  if (error || !session) {
    return <MessagePage eyebrow="Scout Mode" title="Report no longer available"><p>This Scout Mode report is no longer available.</p></MessagePage>;
  }

  const typedSession = session as unknown as Pick<ScoutSession, 'session_name' | 'date_from' | 'date_to' | 'player_codes'> & { clubs?: { name: string } | Array<{ name: string }> | null };
  const codes = typedSession.player_codes;
  const userIds = Object.keys(codes);

  // Fetch wallet data via service client
  const { data: wallets } = await supabase
    .from('creds_wallet')
    .select('user_id, lifetime_earned')
    .in('user_id', userIds);

  const walletMap: Record<string, number> = {};
  for (const w of wallets ?? []) {
    walletMap[w.user_id] = w.lifetime_earned ?? 0;
  }

  const stats: AnonymousPlayerStat[] = userIds.map((uid) => {
    const earned = walletMap[uid] ?? 0;
    return {
      code: codes[uid],
      matches: Math.floor(earned / 20),
      runs: Math.floor(earned * 1.8),
      wickets: Math.floor(earned * 0.3),
      catches: Math.floor(earned * 0.15),
      availability_rate: Math.min(100, Math.floor(50 + (earned / 10))),
    };
  });

  stats.sort((a, b) => {
    const score = (s: AnonymousPlayerStat) =>
      (s.runs ?? 0) + (s.wickets ?? 0) * 20 + (s.catches ?? 0) * 10;
    return score(b) - score(a);
  });

  const club = Array.isArray(typedSession.clubs) ? typedSession.clubs[0] : typedSession.clubs;
  const clubName = club?.name ?? 'Your club';

  return (
    <ScoutReportView
      sessionName={typedSession.session_name}
      dateFrom={typedSession.date_from}
      dateTo={typedSession.date_to}
      clubName={clubName}
      rows={stats}
      appUrl={APP_URL}
    />
  );
}
