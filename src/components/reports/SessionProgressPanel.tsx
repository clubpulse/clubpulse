import type { SessionProgress } from '@/lib/reports/session-progress';
import { DownloadReportButton } from './DownloadReportButton';
import { dayLabel } from '@/lib/reports/text';

const card = { background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: 18 } as const;
const HEADING = { fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800 } as const;

export function SessionProgressPanel({ progress, sessionParam, childId }: { progress: SessionProgress | null; sessionParam: string; childId?: string }) {
  const q = new URLSearchParams({ session: sessionParam });
  if (childId) q.set('child', childId);
  return (
    <section style={{ ...card, display: 'grid', gap: 12 }} aria-label="Session progress">
      <h2 style={{ ...HEADING, margin: 0, fontSize: 18, color: '#F0E2BE' }}>Session progress</h2>
      {!progress ? (
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.78)' }}>No analysed clip of this kind is saved yet.</p>
      ) : (
        <>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.78)' }}>{progress.kind}</p>
          <p style={{ margin: 0 }}><span style={{ ...HEADING, fontSize: 32, color: '#C6FF1A' }}>{Math.round(progress.current.overall)}</span> this session</p>
          {progress.comparison ? (
            <>
              <p style={{ margin: 0 }}>{progress.comparison.headline}</p>
              {progress.comparison.better.length > 0 && (
                <div>
                  <h3 style={{ ...HEADING, margin: 0, fontSize: 15, color: '#F0E2BE' }}>What improved</h3>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>{progress.comparison.better.map((c) => <li key={c.key}>{c.label}. {c.text}</li>)}</ul>
                </div>
              )}
              {progress.comparison.worse.length > 0 && (
                <div>
                  <h3 style={{ ...HEADING, margin: 0, fontSize: 15, color: '#F0E2BE' }}>What dropped</h3>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>{progress.comparison.worse.map((c) => <li key={c.key}>{c.label}. {c.text}</li>)}</ul>
                </div>
              )}
            </>
          ) : (
            <p style={{ margin: 0 }}>{progress.compareEmpty}</p>
          )}
          {progress.oneFix && <p style={{ margin: 0 }}><strong>One fix. </strong>{progress.oneFix}</p>}
          <h3 style={{ ...HEADING, margin: 0, fontSize: 15, color: '#F0E2BE' }}>Last five clips of this kind</h3>
          {progress.progressionEmpty ? (
            <p style={{ margin: 0 }}>{progress.progressionEmpty}</p>
          ) : (
            <ol style={{ margin: 0, paddingLeft: 18 }}>
              {[...progress.clips].reverse().map((c) => (
                <li key={c.id}>{dayLabel(c.createdAt)}: mark {Math.round(c.overall)}</li>
              ))}
            </ol>
          )}
          {progress.trend && !progress.progressionEmpty && <p style={{ margin: 0 }}>{progress.trend.text}</p>}
        </>
      )}
      <DownloadReportButton href={`/api/reports/session-progress?${q.toString()}`} filename="shiftup-session-progress.pdf" label="Download report" />
    </section>
  );
}
