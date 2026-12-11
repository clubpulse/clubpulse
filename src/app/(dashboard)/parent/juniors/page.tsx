import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { listJuniorsForParent } from '@/lib/mobile/club-data';
import { Glyph } from '@/components/icons/Glyph';
import { cardStyle } from '@/components/community/ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My Juniors' };

const page = { maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: "'Inter', sans-serif" } as const;
const title = { fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 32, letterSpacing: '-0.03em', margin: '8px 0' } as const;

export default async function MyJuniorsPage() {
  const user = await requireUser();
  const juniors = await listJuniorsForParent(user.id);
  return (
    <div style={page}>
      <h1 style={title}><Glyph e="👪" size={28} /> My Juniors</h1>
      <p style={{ marginTop: 0, opacity: 0.75 }}>Your children: consents, details and safeguarding. A club admin confirms each new link.</p>
      <p><Link href="/parent/juniors/new" style={{ color: '#60A5FA', fontWeight: 700 }}>Add a junior</Link></p>
      {juniors.length === 0 && (
        <div style={cardStyle}>
          <p style={{ margin: 0 }}>No linked juniors yet. Children you register with your club will appear here.</p>
        </div>
      )}
      {juniors.map((j) => (
        <Link key={j.id} href={`/parent/juniors/${j.id}`} style={{ ...cardStyle, display: 'block', marginBottom: 12, textDecoration: 'none', color: 'inherit' }}>
          <strong>{j.full_name}</strong>
          <p style={{ margin: '6px 0 0', opacity: 0.75 }}>
            {j.link_verified ? 'Linked' : 'Waiting for the club'} · {j.consent_given ? 'Consent given' : 'Consent needed'}
          </p>
        </Link>
      ))}
      <p style={{ fontSize: 13, opacity: 0.7 }}>If a child is in immediate danger, call 999.</p>
    </div>
  );
}
