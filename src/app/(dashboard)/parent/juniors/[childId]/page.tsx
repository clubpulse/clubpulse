import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { getJuniorForParent } from '@/lib/mobile/club-data';
import { JuniorConsents } from '@/components/community/JuniorForms';
import { cardStyle } from '@/components/community/ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Junior' };

function shown(value: string | null): string {
  return value && value.trim() ? value : 'Not given';
}

export default async function JuniorPage({ params }: { params: Promise<{ childId: string }> }) {
  const user = await requireUser();
  const { childId } = await params;
  const junior = await getJuniorForParent(user.id, childId);
  if (!junior) notFound();
  const born = junior.date_of_birth
    ? new Date(`${junior.date_of_birth}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    : 'Not given';
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: "'Inter', sans-serif" }}>
      <p><Link href="/parent/juniors" style={{ color: '#C6FF1A' }}>My Juniors</Link></p>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 4 }}>{junior.full_name}</h1>
      <p style={{ marginTop: 0, opacity: 0.75 }}>{junior.link_verified ? 'Linked' : 'Waiting for the club to confirm this link'} · {junior.relationship}</p>
      <div style={cardStyle}>
        <p><strong>Date of birth.</strong> {born}</p>
        <p><strong>Emergency contact.</strong> {shown(junior.emergency_contact_name)}{junior.emergency_contact_phone ? ` · ${junior.emergency_contact_phone}` : ''}</p>
        <p style={{ marginBottom: 0 }}><strong>Medical notes.</strong> {shown(junior.medical_notes)}</p>
      </div>
      <h2 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: 20 }}>Consents</h2>
      <p style={{ opacity: 0.75 }}>You can give or withdraw each one. The club sees the latest choice.</p>
      <JuniorConsents childId={junior.id} initial={junior.consents} />
      <p style={{ fontSize: 13, opacity: 0.7 }}>If a child is in immediate danger, call 999.</p>
    </div>
  );
}
