import type { Metadata } from 'next';
import Link from 'next/link';
import { ListRow, Note } from '@/components/app/blocks';

export const metadata: Metadata = { title: 'Play' };

// Match Play: one panel card per game, the same rows as every other V6 list. The back link is for the website only; inside the
// phone app the Academy hub above already has the tab and the MATCH PLAY | NET PLAN | COACH AI segments.
const GAMES = [
  { href: '/academy/play/umpire', title: "Umpire's Call", detail: 'Five decisions', icon: 'check' },
  { href: '/academy/play/whoami', title: 'Who Am I?', detail: 'Name the cricketer', icon: 'user' },
  { href: '/academy/play/scorecard', title: 'Scorecard Detective', detail: 'Find the missing number', icon: 'chart' },
  { href: '/academy/play/manager', title: 'Season Manager', detail: 'Pick your eleven', icon: 'users' },
  { href: '/academy/play/auction', title: 'Auction Room', detail: 'Build a squad of 15', icon: 'coins' },
  { href: '/games', title: 'Daily Scores games', detail: 'Spin, quiz, timing and higher or lower', icon: 'cal' },
];

export default function PlayPage() {
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Link href="/academy" className="app-arrow-link app-hide-in-app" style={{ margin: 0, color: '#101211' }}>← Academy</Link>
      <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 28, letterSpacing: '-0.02em' }}>Play</h1>
      <Note>One game at a time. You earn Scores for doing well, and nothing is staked.</Note>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {GAMES.map((g) => <ListRow key={g.href} href={g.href} icon={g.icon} title={g.title} sub={g.detail} />)}
      </div>
    </div>
  );
}
