import { Activity, BarChart3, Target } from 'lucide-react';
import { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { loadProgress } from '@/lib/analysis/session-server';
import { DownloadReportButton } from '@/components/reports/DownloadReportButton';

export const metadata: Metadata = {
  title: 'My Progress',
  description: 'Your technique marks over time.',
};

const SYNE = "var(--font-syne), 'Barlow Condensed', sans-serif";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Latest 20 values as flex bars clipped inside the card, so bars never spill past its edge. The phone draws the same chart.
function Series({ label, values, unit, color, delta }: { label: string; values: number[]; unit: string; color: string; delta: number | null }) {
  if (values.length < 2) return null;
  const latest = values[values.length - 1];
  const change = delta ?? latest - values[0];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const height = (v: number) => (hi === lo ? 18 : 8 + (28 * (v - lo)) / (hi - lo));
  const whole = unit === '/100';
  return (
    <div style={{ background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '14px', padding: '18px', overflow: 'hidden', minWidth: 0 }}>
      <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.72)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, margin: '0 0 4px' }}>{label}</p>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
        <span style={{ fontSize: '28px', fontWeight: 800, color: '#fff', fontFamily: SYNE }}>{whole ? Math.round(latest) : latest.toFixed(1)}</span>
        <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.72)' }}>{unit}</span>
      </div>
      <p style={{ fontSize: '13px', fontWeight: 700, margin: '2px 0 0', color: change >= 0 ? '#22C55E' : '#F87171' }}>{change >= 0 ? '+' : ''}{whole ? Math.round(change) : change.toFixed(1)} since the first</p>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '36px', marginTop: '10px', overflow: 'hidden' }} aria-hidden>
        {values.map((v, i) => <div key={i} style={{ flex: '1 1 0', minWidth: 0, height: `${height(v)}px`, borderRadius: '3px', background: i === values.length - 1 ? color : `${color}66` }} />)}
      </div>
      <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.72)', margin: '8px 0 0' }}>Latest {values.length}, oldest to newest</p>
    </div>
  );
}

export default async function MyProgressPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  const report = (await loadProgress(supabase, user.id)) ?? { count: 0, ballCount: 0, poseCount: 0, marks: [], speeds: [], markDelta: null, speedDelta: null, sessions: [] };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', fontFamily: "'Inter', sans-serif" }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontFamily: SYNE, fontWeight: 800, fontSize: '26px', color: '#fff', margin: '0 0 6px', letterSpacing: '-0.3px' }}>My Progress</h1>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.72)', margin: 0 }}>
            {report.count === 0
              ? 'Your marks will collect here after you film.'
              : `${report.count} session${report.count === 1 ? '' : 's'} · ${report.poseCount + report.ballCount} ball${report.poseCount + report.ballCount === 1 ? '' : 's'}`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <DownloadReportButton href="/api/reports/progress" filename="shiftup-progress.pdf" />
          <Link href="/analyse" style={{ padding: '10px 20px', background: '#C6FF1A', borderRadius: '10px', color: '#0A1024', fontSize: '14px', fontWeight: 700, textDecoration: 'none' }}>New session</Link>
        </div>
      </div>

      {report.count === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 24px', background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px' }}>
          <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'center' }}><BarChart3 aria-hidden size={40} color="#C6FF1A" /></div>
          <p style={{ fontSize: '18px', fontWeight: 700, color: '#fff', margin: '0 0 8px' }}>Nothing saved yet</p>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.72)', margin: '0 0 24px' }}>Film a shot or a delivery. Each mark lands here, newest first.</p>
          <Link href="/analyse" style={{ display: 'inline-block', padding: '12px 24px', background: '#C6FF1A', borderRadius: '10px', color: '#0A1024', fontSize: '14px', fontWeight: 700, textDecoration: 'none' }}>Analyse a clip</Link>
        </div>
      ) : (
        <>
          {(report.marks.length >= 2 || report.speeds.length >= 2) && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              <Series label="Technique mark" values={report.marks} unit="/100" color="#22C55E" delta={report.markDelta} />
              <Series label="Delivery speed" values={report.speeds} unit="km/h" color="#C6FF1A" delta={report.speedDelta} />
            </div>
          )}
          <section style={{ background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px', padding: '8px 18px 4px' }}>
            <h2 style={{ fontFamily: SYNE, fontSize: '16px', fontWeight: 800, color: '#fff', margin: '12px 0' }}>Sessions</h2>
            {report.sessions.map((s, i) => (
              <Link key={s.param} href={`/sessions/${s.param}`} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '14px 0', minHeight: '44px', textDecoration: 'none', borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.12)' }}>
                {s.kind === 'ball' ? <Target aria-hidden size={18} color="#C6FF1A" /> : <Activity aria-hidden size={18} color="#22C55E" />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>{formatDate(s.at)}</span>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#0A1024', background: '#C6FF1A', borderRadius: '999px', padding: '2px 10px' }}>{s.ballCount} {s.ballCount === 1 ? 'ball' : 'balls'}</span>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: s.kind === 'ball' ? '#C6FF1A' : '#22C55E' }}>{s.kind === 'ball' ? s.headline : s.avgMark !== null ? `${s.avgMark} avg` : s.headline}</span>
                  </div>
                  {s.note && <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', lineHeight: 1.5, margin: '8px 0 0', whiteSpace: 'pre-line' }}>{s.note}</p>}
                </div>
              </Link>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
