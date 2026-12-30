import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { getAgeInfo } from '@/lib/academy-v1/age';
import { adultGuidanceLabel, buildUpColumn, ecbRowForAge, isUnder13 } from '@/lib/academy-v1/rules';
import { W } from '@/lib/wellness/v1';
import { AgeStep } from '@/components/wellness/v1/AgeStep';
import { OversLog } from '@/components/wellness/v1/OversLog';
import { wellnessAccessFor } from '@/lib/wellness/eligibility-server';
import { WellnessNotice } from '@/components/wellness/v1/WellnessNotice';
import { WellnessFrame, card, eyebrow } from '@/components/wellness/v1/WellnessFrame';

export const metadata: Metadata = { title: 'Recovery and workload | Wellness' };

const th = { padding: 6, textAlign: 'left' } as const;
const td = { padding: 6, borderTop: '1px solid rgba(16,18,17,0.12)' } as const;

export default async function RecoveryPage() {
  const user = await requireUser();
  const access = await wellnessAccessFor(user.id, 'recovery_education');
  if (!access.allowed) {
    if (access.reason === 'managed_by_parent') {
      const { ParentManagedNotice } = await import('@/components/wellness/v1/ParentManagedNotice');
      return <ParentManagedNotice current="recovery" />;
    }
    return <WellnessFrame current="recovery"><WellnessNotice decision={access} /></WellnessFrame>;
  }
  const logAccess = await wellnessAccessFor(user.id, 'recovery_log');
  const { age } = await getAgeInfo(user.id);
  const r = W.recovery;
  const w = r.workload;
  const row = age != null ? ecbRowForAge(age) : null;
  const label = age != null ? adultGuidanceLabel(age) : null;
  const col = age != null ? buildUpColumn(age) : null;
  const limit = w.matchLimits.find((x) => x.age === row);
  const weekly = w.weekly.find((x) => x.age === row);
  const rest = w.rest.find((x) => x.age === row);
  return (
    <WellnessFrame current="recovery">
      {[['Sleep', r.sleep], ['Hydration', r.hydration], ['Cool-down', r.coolDown]].map(([t, body]) => (
        <section key={t} style={{ ...card, display: 'grid', gap: 6 }}><h2 style={eyebrow}>{t}</h2><p style={{ margin: 0, lineHeight: 1.5 }}>{body}</p></section>
      ))}

      <section style={{ ...card, display: 'grid', gap: 12 }} aria-label="Bowler workload" data-workload>
        <h2 style={eyebrow}>Bowler workload</h2>
        <p style={{ margin: 0 }}>{w.who}</p>
        <p style={{ margin: 0 }}>{w.why}</p>
        {age == null || !row ? <AgeStep /> : (
          <>
            {label && <p style={{ margin: 0, padding: 12, borderRadius: 4, background: '#F0E2BE', color: '#0A1024', fontWeight: 600 }} data-adult-label>{label}</p>}
            <p style={{ margin: 0 }}>Showing the figures for <strong>{row}</strong>{label ? ' (18 and 19 year olds)' : ''}.</p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <tbody>
                  <tr><th style={th}>Overs per spell</th><td style={td}>{limit?.perSpell}</td></tr>
                  <tr><th style={th}>Overs per day</th><td style={td}>{limit?.perDay}</td></tr>
                  <tr><th style={th}>Target overs per week</th><td style={td}>{weekly?.target}</td></tr>
                  <tr><th style={th}>Rest after 0 days / 1 day / 2 days</th><td style={td}>{rest?.rest0} / {rest?.rest1} / {rest?.rest2}</td></tr>
                </tbody>
              </table>
            </div>
            <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 4 }}>{w.matchRules.map((x) => <li key={x}>{x}</li>)}</ul>
            <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 4 }}>{w.restRules.map((x) => <li key={x}>{x}</li>)}</ul>
            <p style={{ margin: 0 }}>{w.buildUpNote}</p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead><tr><th style={th}>Weeks off bowling</th><th style={th}>Overs in the first week back</th></tr></thead>
                <tbody>{w.buildUp.map((b) => <tr key={b.weeksOff}><td style={td}>{b.weeksOff}</td><td style={td}>{col ? (b as Record<string, string>)[col] : ''}</td></tr>)}</tbody>
              </table>
            </div>
            <p style={{ margin: 0 }}>{w.growth}</p>
            <h3 style={eyebrow}>Overs log</h3>
            {logAccess.allowed ? <OversLog target={weekly?.target ?? '0-0'} /> : <WellnessNotice decision={logAccess} />}
            {isUnder13(age) && <p style={{ margin: 0, color: '#3d4440' }}>Ask a grown-up or your coach to check these with you.</p>}
          </>
        )}
      </section>

      <section style={{ ...card, display: 'grid', gap: 8 }} aria-label="Red flags">
        <h2 style={eyebrow}>Red flags</h2>
        <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 4 }}>{r.redFlags.items.map((x) => <li key={x}>{x}</li>)}</ul>
        <p style={{ margin: 0 }}>{r.redFlags.footer}</p>
      </section>
    </WellnessFrame>
  );
}
