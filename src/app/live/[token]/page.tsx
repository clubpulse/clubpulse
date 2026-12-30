import type { Metadata } from 'next';
import { getPublicScorecard } from '@/lib/match-day/public';
import { MessagePage } from '@/components/public/pages/system/TokenFrame';
import { LiveScorecardView } from '@/components/public/pages/system/RecordViews';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Live scorecard',
  robots: { index: false, follow: false },
};

// Public, read-only scorecard. No sign-in. Refreshes every ten seconds while the match is live.
export default async function LiveScorecardPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const m = await getPublicScorecard(token);

  if (!m) {
    return <MessagePage eyebrow="Live scorecard" title="Scorecard not available"><p>This scorecard is not available.</p></MessagePage>;
  }

  return <LiveScorecardView m={m} />;
}
