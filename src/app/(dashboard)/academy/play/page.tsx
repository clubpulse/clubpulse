import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Play' };

const GAMES = [
  { href: '/academy/play/umpire', title: "Umpire's Call", detail: 'Five decisions' },
  { href: '/academy/play/whoami', title: 'Who Am I?', detail: 'Name the cricketer' },
  { href: '/academy/play/scorecard', title: 'Scorecard Detective', detail: 'Find the missing number' },
  { href: '/academy/play/manager', title: 'Season Manager', detail: 'Pick your eleven' },
  { href: '/academy/play/auction', title: 'Auction Room', detail: 'Build a squad of 15' },
];

export default function PlayPage() {
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16 }}>
      <p><Link href="/academy">← Academy</Link></p>
      <h1>Play</h1>
      <p>One game at a time. You earn Scores for doing well, and nothing is staked.</p>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {GAMES.map((g) => (
          <li key={g.href} style={{ padding: '12px 0', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <Link href={g.href}><strong>{g.title}</strong></Link>
            <div style={{ opacity: 0.7 }}>{g.detail}</div>
          </li>
        ))}
      </ul>
      <p><Link href="/games">Daily Scores games</Link> · spin, quiz, timing and higher or lower.</p>
    </div>
  );
}
