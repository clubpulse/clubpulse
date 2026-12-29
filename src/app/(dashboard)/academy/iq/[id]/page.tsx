import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { biteById } from '@/lib/academy/cricket-iq';
import { loadIqCompleted } from '@/lib/academy/iq-service';
import { IqBiteView } from '@/components/academy/iq/IqBite';

export const metadata: Metadata = { title: 'Cricket IQ | Academy' };
export const dynamic = 'force-dynamic';

export default async function CricketIqBitePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const bite = biteById(id);
  if (!bite) notFound();
  const done = (await loadIqCompleted(user.id)).includes(bite.id);
  return (
    <div data-academy-screen="iq-bite" style={{ maxWidth: 680, margin: '0 auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Link href="/academy/iq" className="app-arrow-link app-hide-in-app" style={{ margin: 0, color: '#101211' }}>← Cricket IQ</Link>
      <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 28, letterSpacing: '-0.02em' }}>{bite.title}</h1>
      <IqBiteView bite={bite} alreadyDone={done} />
    </div>
  );
}
