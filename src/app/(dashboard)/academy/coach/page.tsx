import type { Metadata } from 'next';
import Link from 'next/link';
import { CoachDesk } from '@/components/academy/CoachDesk';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Coach desk' };

export default function CoachPage() {
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16 }}>
      <p><Link href="/academy">← Academy</Link></p>
      <h1>Coach desk</h1>
      <CoachDesk />
    </div>
  );
}
