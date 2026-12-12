import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { clubhouseFor } from '@/lib/club/home';
import { Glyph } from '@/components/icons/Glyph';
import { cardStyle } from '@/components/community/ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Clubhouse' };

export default async function ClubhousePage() {
  const user = await requireUser();
  const club = await clubhouseFor(user.id);
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: "'Inter', sans-serif" }}>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, letterSpacing: '-0.03em', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Glyph e="🏟️" size={28} /> Clubhouse
      </h1>
      {!club && <div style={cardStyle}><p style={{ margin: 0 }}>You are not in a club yet. A club admin can invite you.</p></div>}
      {club && (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0, fontFamily: "'Bricolage Grotesque', sans-serif" }}>{club.name}</h2>
          <p style={{ opacity: 0.75 }}>{club.members} {club.members === 1 ? 'member' : 'members'}</p>
          {club.admin && (
            <p style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link href="/admin/club" style={{ color: '#C6FF1A' }}>Club home</Link>
              <Link href="/admin/club/members" style={{ color: '#C6FF1A' }}>Members</Link>
              <Link href="/admin/club/safeguarding" style={{ color: '#C6FF1A' }}>Safeguarding</Link>
              <Link href="/admin/club/coaches" style={{ color: '#C6FF1A' }}>Coaches</Link>
            </p>
          )}
          {!club.admin && <p style={{ marginBottom: 0, opacity: 0.75 }}>Invites and member requests are handled by your club admin.</p>}
        </div>
      )}
    </div>
  );
}
