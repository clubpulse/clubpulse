import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { communityOpen, getNearbyClubs } from '@/lib/community/service';
import { isScope, SCOPES, type Scope } from '@/lib/community/rules';
import { filtersFrom } from '@/lib/community/filters';
import { followAction } from '@/lib/actions/community-social';
import { ActionButton, ClosedNotice, cardStyle } from '@/components/community/ui';
import { Glyph } from '@/components/icons/Glyph';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Club Pages' };

const LABELS: Record<Scope, string> = {
  club: 'My club',
  miles: 'Near you',
  league: 'My league',
  county: 'My county',
  all: 'Everywhere',
};

const chip = (on: boolean) => ({
  display: 'inline-block',
  margin: '0 8px 8px 0',
  padding: '8px 14px',
  borderRadius: 999,
  textDecoration: 'none',
  fontWeight: 700,
  fontSize: 14,
  color: on ? '#0A1024' : '#fff',
  background: on ? '#60A5FA' : 'transparent',
  border: '1px solid rgba(255,255,255,0.2)',
}) as const;

export default async function ClubPages({ searchParams }: { searchParams: Promise<{ scope?: string; within?: string }> }) {
  const user = await requireUser();
  if (!communityOpen()) return <ClosedNotice />;
  const sp = await searchParams;
  const scope: Scope = isScope(sp.scope) ? sp.scope : 'miles';
  const within = filtersFrom((k) => (k === 'within' ? sp.within ?? null : null)).within;
  const result = await getNearbyClubs(user.id, scope, within);
  const href = (next: { scope?: Scope; within?: number | null }) => {
    const s = next.scope ?? scope;
    const w = next.within === undefined ? within : next.within;
    const q = new URLSearchParams({ scope: s });
    if (w) q.set('within', String(w));
    return `/community/clubs?${q.toString()}`;
  };
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 16, fontFamily: "'Inter', sans-serif" }}>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, letterSpacing: '-0.03em', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Glyph e="🏟️" size={28} /> Club Pages
      </h1>
      <p style={{ opacity: 0.75 }}>Find, follow and visit clubs near you.</p>
      <div>
        {SCOPES.filter((s) => s !== 'club').map((s) => (
          <Link key={s} href={href({ scope: s })} style={chip(scope === s)}>{LABELS[s]}</Link>
        ))}
      </div>
      <div>
        {[5, 10, 25].map((miles) => (
          <Link key={miles} href={href({ within: within === miles ? null : miles })} style={chip(within === miles)}>{miles} miles</Link>
        ))}
      </div>
      {!result.success && <p>{result.error}</p>}
      {result.success && result.data.clubs.length === 0 && <p>No other clubs in this area yet. Try a wider one.</p>}
      {result.success && result.data.clubs.map((c) => (
        <div key={c.id} style={{ ...cardStyle, marginBottom: 12 }}>
          <h2 style={{ margin: '0 0 4px', fontFamily: "'Bricolage Grotesque', sans-serif" }}>
            <Link href={`/community/clubs/${c.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>{c.name}</Link>
          </h2>
          <p style={{ margin: '0 0 8px', opacity: 0.7 }}>{[c.county, c.league, c.distance].filter(Boolean).join(' · ') || 'Club page'}</p>
          {c.headline && <p style={{ margin: '0 0 8px' }}>{c.headline}</p>}
          {c.netsNotes && <p style={{ margin: '0 0 8px', opacity: 0.8 }}>Nets: {c.netsNotes}</p>}
          <ActionButton label={c.following ? 'Following' : 'Follow club'} quiet={c.following} run={followAction.bind(null, 'club', c.id, !c.following)} />
        </div>
      ))}
    </div>
  );
}
