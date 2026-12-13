import { Glyph } from '@/components/icons/Glyph';
import { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { asAnalysisRows, summariseProgress } from '@/lib/analysis/reports';

export const metadata: Metadata = {
  title: 'My Progress',
  description: 'Your technique marks over time.',
};

const SYNE = "'Bricolage Grotesque', sans-serif";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function Series({ label, values, unit, color }: { label: string; values: number[]; unit: string; color: string }) {
  if (values.length < 2) return null;
  const latest = values[values.length - 1];
  const first = values[0];
  const delta = latest - first;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const w = 160;
  const h = 40;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 6) - 3;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '14px', padding: '18px' }}>
      <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.72)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, margin: '0 0 4px' }}>{label}</p>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '12px' }}>
        <span style={{ fontSize: '28px', fontWeight: 800, color: '#fff', fontFamily: SYNE }}>{unit === '/100' ? Math.round(latest) : latest.toFixed(1)}</span>
        <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.72)' }}>{unit}</span>
        <span style={{ fontSize: '13px', fontWeight: 700, color: delta >= 0 ? '#22C55E' : '#F87171' }}>{delta >= 0 ? '+' : ''}{unit === '/100' ? Math.round(delta) : delta.toFixed(1)}</span>
      </div>
      <svg width={w} height={h} aria-hidden>
        <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.72)', margin: '8px 0 0' }}>{values.length} sessions, oldest to newest</p>
    </div>
  );
}

export default async function MyProgressPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  const { data: rows } = await supabase
    .from('analysis_results')
    .select('id, created_at, analysis_type, result_json, coaching_paragraph')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  const report = summariseProgress(asAnalysisRows(rows));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', fontFamily: "'Inter', sans-serif" }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontFamily: SYNE, fontWeight: 800, fontSize: '26px', color: '#fff', margin: '0 0 6px', letterSpacing: '-0.3px' }}>My Progress</h1>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.72)', margin: 0 }}>
            {report.count === 0
              ? 'Your marks will collect here after you film.'
              : `${report.count} session${report.count === 1 ? '' : 's'} · ${report.poseCount} technique · ${report.ballCount} ball track`}
          </p>
        </div>
        <Link href="/analyse" style={{ padding: '10px 20px', background: '#C6FF1A', borderRadius: '10px', color: '#0A1024', fontSize: '14px', fontWeight: 700, textDecoration: 'none' }}>New session</Link>
      </div>

      {report.count === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 24px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px' }}>
          <div style={{ marginBottom: '16px' }}><Glyph e="📊" size={40} /></div>
          <p style={{ fontSize: '18px', fontWeight: 700, color: '#fff', margin: '0 0 8px' }}>Nothing saved yet</p>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.72)', margin: '0 0 24px' }}>Film a shot or a delivery. Each mark lands here, newest first.</p>
          <Link href="/analyse" style={{ display: 'inline-block', padding: '12px 24px', background: '#C6FF1A', borderRadius: '10px', color: '#0A1024', fontSize: '14px', fontWeight: 700, textDecoration: 'none' }}>Analyse a clip</Link>
        </div>
      ) : (
        <>
          {(report.marks.length >= 2 || report.speeds.length >= 2) && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              <Series label="Technique mark" values={report.marks} unit="/100" color="#22C55E" />
              <Series label="Delivery speed" values={report.speeds} unit="km/h" color="#C6FF1A" />
            </div>
          )}
          <section style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px', padding: '8px 18px 4px' }}>
            <h2 style={{ fontFamily: SYNE, fontSize: '16px', fontWeight: 800, color: '#fff', margin: '12px 0' }}>Sessions</h2>
            {report.sessions.map((s, i) => (
              <div key={s.id} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '14px 0', borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.12)' }}>
                <Glyph e={s.kind === 'ball' ? '🎯' : '🏏'} size={18} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'baseline' }}>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>{s.kind === 'ball' ? 'Ball track' : 'Technique'}</span>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: s.kind === 'ball' ? '#C6FF1A' : '#22C55E' }}>{s.headline}</span>
                    <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.72)' }}>{formatDate(s.at)}</span>
                  </div>
                  {s.note && <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)', lineHeight: 1.5, margin: '8px 0 0' }}>{s.note}</p>}
                </div>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
