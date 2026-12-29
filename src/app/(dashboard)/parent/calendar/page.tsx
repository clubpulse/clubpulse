import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { listParentFixtures } from '@/lib/parent/fixtures';
import { rolesOf } from '@/lib/scores/eligibility';
import { mayEarnV1 } from '@/lib/scores/v1';
import { createAdminClient } from '@/lib/supabase/admin';
import { cardStyle } from '@/components/community/ui';
import { ParentFixtureActions } from '@/components/parent/ParentFixtureActions';

export const metadata: Metadata = { title: 'Calendar' };

const wrap = { maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: "'Inter', sans-serif" } as const;

// Parent calendar: what is coming up at the club your juniors play for.
export default async function ParentCalendar() {
  const user = await requireUser();
  const rows = await listParentFixtures(user.id);
  const parent = mayEarnV1('v1_parent_checkin', await rolesOf(createAdminClient(), user.id));
  return (
    <div style={wrap}>
      <h1 style={{ fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 32, letterSpacing: '-0.03em', margin: '8px 0' }}>Calendar</h1>
      <p style={{ marginTop: 0, opacity: 0.75 }}>Upcoming games and sessions at your club.</p>
      {parent && rows.length > 0 && (
        <p style={{ marginTop: 0, opacity: 0.75 }}>Check in for a fixture, or confirm matchday support such as a lift.</p>
      )}
      {rows.length === 0 ? (
        <div style={cardStyle}><p style={{ margin: 0 }}>Nothing is listed yet. Dates appear here when your club adds them.</p></div>
      ) : rows.map((f) => (
        <div key={f.id} style={{ ...cardStyle, marginBottom: 10 }}>
          <strong>{new Date(`${f.match_date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}</strong>
          <p style={{ margin: '6px 0 0', opacity: 0.8 }}>{f.opponent ? `v ${f.opponent}` : 'Club session'}{f.venue ? ` at ${f.venue}` : ''}</p>
          {parent && <ParentFixtureActions fixtureId={f.id} checkedIn={f.checkedIn} transportConfirmed={f.transportConfirmed} />}
        </div>
      ))}
      <p><Link href="/small-group" style={{ color: '#C6FF1A', fontWeight: 700 }}>Small-group sessions you can book</Link></p>
    </div>
  );
}
