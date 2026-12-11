import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { pointsTable } from '@/lib/club/home';
import { Glyph } from '@/components/icons/Glyph';
import { cardStyle } from '@/components/community/ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Points Table' };

export default async function PointsPage() {
  const user = await requireUser();
  const table = await pointsTable(user.id);
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: "'Inter', sans-serif" }}>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, letterSpacing: '-0.03em', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Glyph e="🏆" size={28} /> Points Table
      </h1>
      {!table.ok && table.reason === 'junior' && <div style={cardStyle}><p style={{ margin: 0 }}>The points table is for adults.</p></div>}
      {!table.ok && table.reason === 'none' && <div style={cardStyle}><p style={{ margin: 0 }}>You are not in a club yet.</p></div>}
      {!table.ok && table.reason === 'error' && <div style={cardStyle}><p style={{ margin: 0 }}>Could not load the points table.</p></div>}
      {table.ok && (
        <>
          <p style={{ opacity: 0.75 }}>{table.clubName}. Scores for taking part. Juniors are not listed.</p>
          {table.rows.length === 0 && <p>No adult members to show yet.</p>}
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
            {table.rows.map((row, i) => (
              <li key={`${row.name}-${i}`} style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span><strong style={{ color: '#EFC84A', marginRight: 10 }}>{i + 1}</strong>{row.name}</span>
                <span style={{ fontWeight: 800 }}>{row.scores}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
