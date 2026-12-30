import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { KnowledgePlay } from '@/components/academy/KnowledgePlay';
import { ManagerPlay } from '@/components/academy/ManagerPlay';
import { AuctionPlay } from '@/components/academy/AuctionPlay';

export const metadata: Metadata = { title: 'Play' };

const KNOWLEDGE = ['umpire', 'scorecard'];

export default async function GamePage({ params }: { params: Promise<{ game: string }> }) {
  const { game } = await params;
  if (game === 'whoami') notFound();
  const known = KNOWLEDGE.includes(game) || game === 'manager' || game === 'auction';
  if (!known) notFound();
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
      <p><Link href="/academy/play">Play</Link></p>
      {KNOWLEDGE.includes(game) && <KnowledgePlay game={game} />}
      {game === 'manager' && <ManagerPlay />}
      {game === 'auction' && <AuctionPlay />}
    </div>
  );
}
