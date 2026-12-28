import { adultFeatureAccess } from '@/lib/safeguarding/adult-features';
import { Glyph } from '@/components/icons/Glyph';
/**
 * Development: where each technique mark is heading over the next 5 sessions.
 * The maths lives in src/lib/analysis/reports.ts, which the phone API uses too.
 */

import { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { asAnalysisRows, summariseDevelopment, trendTone, type DevMetric } from '@/lib/analysis/reports';

export const metadata: Metadata = {
  title: 'Development',
  description: 'Where your technique marks are heading, from your analysis sessions.',
};

const SYNE = "var(--font-syne), 'Barlow Condensed', sans-serif";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function Sparkline({ values, color, projected }: { values: number[]; color: string; projected?: number }) {
  const all = projected != null ? [...values, projected] : values;
  if (all.length < 2) return null;
  const max = Math.max(...all);
  const min = Math.min(...all);
  const range = max - min || 1;
  const w = 160;
  const h = 44;
  const pt = (v: number, i: number) => {
    const x = (i / (all.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 8) - 4;
    return { x, y };
  };
  const pts = all.map((v, i) => pt(v, i));
  const solid = pts.slice(0, values.length);
  const path = solid.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const last = solid[solid.length - 1];
  const end = pts[pts.length - 1];

  return (
    <svg width={w} height={h} style={{ overflow: 'visible' }} aria-hidden>
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {projected != null && last && end && (
        <line x1={last.x.toFixed(1)} y1={last.y.toFixed(1)} x2={end.x.toFixed(1)} y2={end.y.toFixed(1)} stroke={color} strokeWidth="1.5" strokeDasharray="4 3" opacity={0.55} />
      )}
      {solid.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={i === solid.length - 1 ? 4 : 2.5} fill={color} opacity={i === solid.length - 1 ? 1 : 0.5} />)}
      {projected != null && end && <circle cx={end.x} cy={end.y} r={3.5} fill="none" stroke={color} strokeWidth="1.5" opacity={0.7} />}
    </svg>
  );
}

function MetricCard({ metric, color }: { metric: DevMetric; color: string }) {
  const tone = trendTone(metric.word);
  const delta = metric.projected - metric.current;
  return (
    <div style={{ background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '14px', padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' }}>
        <div>
          <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.72)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, margin: '0 0 4px' }}>{metric.label}</p>
          <span style={{ fontSize: '28px', fontWeight: 800, color: '#fff', fontFamily: SYNE }}>{metric.current.toFixed(1)}{metric.unit}</span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '14px', fontWeight: 800, color: tone, fontFamily: SYNE }}>{metric.word}</div>
          <div style={{ fontSize: '12px', color: tone, fontWeight: 600 }}>{delta >= 0 ? '+' : ''}{delta.toFixed(1)}{metric.unit} in 5</div>
        </div>
      </div>
      <Sparkline values={metric.values} color={color} projected={metric.projected} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px' }}>
        <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.72)' }}>{metric.values.length} sessions · {metric.fit}% fit</span>
        <span style={{ fontSize: '11px', color, fontWeight: 600 }}>{metric.projected.toFixed(1)}{metric.unit} next</span>
      </div>
    </div>
  );
}

function Note({ title, body, color }: { title: string; body: string; color: string }) {
  return (
    <div style={{ marginTop: '16px', background: `${color}10`, border: `1px solid ${color}26`, borderRadius: '10px', padding: '14px 18px' }}>
      <p style={{ fontSize: '12px', fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 6px' }}>{title}</p>
      <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.65)', lineHeight: 1.6, margin: 0, whiteSpace: 'pre-line' }}>{body}</p>
    </div>
  );
}

export default async function DevelopmentPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');
  // The Coach AI entry below is only offered to someone who may use it (the page refuses everyone else)
  const coachAiOpen = (await adultFeatureAccess(user.id)).eligible;

  const { data: rows } = await supabase
    .from('analysis_results')
    .select('id, created_at, analysis_type, result_json, coaching_paragraph')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })
    .limit(50);

  const report = summariseDevelopment(asAnalysisRows(rows));
  const bowling = report.metrics.filter((m) => m.group === 'bowling');
  const technique = report.metrics.filter((m) => m.group === 'technique');
  const toneFor = (group: DevMetric['group']) => (group === 'bowling' ? '#C6FF1A' : '#22C55E');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', fontFamily: "'Inter', sans-serif" }}>
      <div>
        <h1 style={{ fontFamily: SYNE, fontWeight: 800, fontSize: '26px', color: '#fff', margin: '0 0 6px', letterSpacing: '-0.3px' }}>Development</h1>
        <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.72)', margin: 0 }}>
          {report.sessionCount === 0
            ? 'Film two sessions and you can see where each mark is heading.'
            : `From your last ${report.sessionCount} session${report.sessionCount === 1 ? '' : 's'}. The dashed point is 5 sessions ahead if this rate holds.`}
        </p>
      </div>

      {report.sessionCount === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 24px', background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px' }}>
          <div style={{ marginBottom: '16px' }}><Glyph e="chart-with-upwards-trend" size={40} /></div>
          <p style={{ fontSize: '18px', fontWeight: 700, color: '#fff', margin: '0 0 8px' }}>No sessions yet</p>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.72)', margin: '0 0 24px' }}>Analyse a shot or a delivery twice, and your trajectory shows up here.</p>
          <Link href="/analyse" style={{ display: 'inline-block', padding: '12px 24px', background: '#C6FF1A', borderRadius: '10px', color: '#0A1024', fontSize: '14px', fontWeight: 700, textDecoration: 'none' }}>Start analysing</Link>
        </div>
      ) : (
        <>
          {(['bowling', 'technique'] as const).map((group) => {
            const list = group === 'bowling' ? bowling : technique;
            const gap = group === 'bowling' ? report.ballGap : report.poseGap;
            const count = group === 'bowling' ? report.ballCount : report.poseCount;
            if (list.length === 0 && gap === 0) return null;
            const title = group === 'bowling' ? 'Bowling' : 'Technique';
            const note = group === 'bowling' ? report.ballNote : report.poseNote;
            return (
              <section key={group}>
                <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px', fontWeight: 700, color: 'rgba(255,255,255,0.75)', margin: '0 0 14px' }}>
                  <Glyph e={group === 'bowling' ? 'direct-hit' : 'cricket-bat-and-ball'} size={18} /> {title}
                </h2>
                {list.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
                    {list.map((m) => <MetricCard key={m.id} metric={m} color={toneFor(group)} />)}
                  </div>
                )}
                {gap > 0 && count > 0 && (
                  <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.72)', margin: list.length ? '14px 0 0' : 0 }}>
                    {gap} more {group === 'bowling' ? 'ball-track' : 'technique'} session{gap === 1 ? '' : 's'} and this trend unlocks.
                  </p>
                )}
                {note && <Note title={`Latest note, ${title.toLowerCase()}`} body={note} color={toneFor(group)} />}
              </section>
            );
          })}

          {report.timeline.length > 0 && (
            <section style={{ background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px', padding: '8px 18px' }}>
              <h2 style={{ fontFamily: SYNE, fontSize: '16px', fontWeight: 800, color: '#fff', margin: '12px 0' }}>Recent sessions</h2>
              {report.timeline.map((s, i) => (
                <div key={s.id} style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '12px 0', borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.12)' }}>
                  <Glyph e={s.kind === 'ball' ? 'direct-hit' : 'cricket-bat-and-ball'} size={18} />
                  <div style={{ flex: 1 }}>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#fff' }}>{s.kind === 'ball' ? 'Ball track' : 'Technique'}</span>
                    <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.72)', marginLeft: '8px' }}>{formatDate(s.at)}</span>
                  </div>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: s.kind === 'ball' ? '#C6FF1A' : '#22C55E' }}>{s.summary}</span>
                </div>
              ))}
            </section>
          )}

          {coachAiOpen && (
            <div style={{ background: 'rgba(198,255,26,0.08)', border: '1px solid rgba(198,255,26,0.18)', borderRadius: '14px', padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
              <div>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#C6FF1A', margin: '0 0 4px' }}>Want a plain explanation of this trend?</p>
                <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.72)', margin: 0 }}>Coach AI can say what to work on next.</p>
              </div>
              <Link href="/companion" style={{ padding: '10px 20px', background: '#C6FF1A', borderRadius: '10px', color: '#0A1024', fontSize: '14px', fontWeight: 700, textDecoration: 'none' }}>Ask Coach AI</Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
