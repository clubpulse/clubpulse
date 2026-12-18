import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { PageTitle, Note } from '@/components/app/blocks';
import { RateSessionForm } from '@/components/coaching/RateSessionForm';

export const metadata: Metadata = { title: 'Rate your session' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A player rates a finished session once. Only their own completed booking opens; anything else is a 404.
export default async function RateSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from('coaching_bookings')
    .select('id, session_date, status, player_rating, listing:coaching_listings(title)')
    .eq('id', id).eq('player_user_id', user.id).maybeSingle();
  if (!data || data.status !== 'completed') notFound();
  const listing = Array.isArray(data.listing) ? data.listing[0] : data.listing;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontFamily: "'Inter', sans-serif", maxWidth: 560 }}>
      <Link href="/coaching?tab=my-bookings" style={{ color: '#C6FF1A', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>My Bookings</Link>
      <PageTitle>Rate your session</PageTitle>
      <Note>{(listing as { title?: string } | null)?.title ?? 'Session'} · {String(data.session_date).slice(0, 10)}</Note>
      {data.player_rating != null ? <Note>You rated this session {data.player_rating} out of 5. Thank you.</Note> : <RateSessionForm bookingId={data.id} />}
    </div>
  );
}
