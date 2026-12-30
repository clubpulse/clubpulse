import type { SessionProgress } from '@/lib/reports/session-progress';
import { DownloadReportButton } from './DownloadReportButton';
import { dayLabel, plainReportText } from '@/lib/reports/text';

const card = { background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: 18 } as const;
const HEADING = { fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800 } as const;

export function SessionProgressPanel({ progress, sessionParam, childId, previousStill, currentStill, thumbs }: {
  progress: SessionProgress | null;
  sessionParam: string;
  childId?: string;
  previousStill?: { url: string; label: string } | null;
  currentStill?: { url: string; label: string } | null;
  thumbs?: Array<{ url: string; label: string } | null>;
}) {
  const q = new URLSearchParams({ session: sessionParam });
  if (childId) q.set('child', childId);
  return (
    <section style={{ ...card, display: 'grid', gap: 12 }} aria-label="Session progress">
      <h2 style={{ ...HEADING, margin: 0, fontSize: 18, color: '#F0E2BE' }}>Session progress</h2>
      {!progress ? (
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.78)' }}>No analysed clip of this kind is saved yet.</p>
      ) : (
        <>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.78)' }}>{plainReportText(progress.kind)}</p>
          <p style={{ margin: 0 }}><span style={{ ...HEADING, fontSize: 32, color: '#C6FF1A' }}>{Math.round(progress.current.overall)}</span> this session</p>
          {progress.comparison ? (
            <>
              <p style={{ margin: 0 }}>{plainReportText(progress.comparison.headline)}</p>
              {progress.comparison.better.length > 0 && (
                <div>
                  <h3 style={{ ...HEADING, margin: 0, fontSize: 15, color: '#F0E2BE' }}>What improved</h3>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>{progress.comparison.better.map((c) => <li key={c.key}>{plainReportText(c.label)}. {plainReportText(c.text)}</li>)}</ul>
                </div>
              )}
              {progress.comparison.worse.length > 0 && (
                <div>
                  <h3 style={{ ...HEADING, margin: 0, fontSize: 15, color: '#F0E2BE' }}>What dropped</h3>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>{progress.comparison.worse.map((c) => <li key={c.key}>{plainReportText(c.label)}. {plainReportText(c.text)}</li>)}</ul>
                </div>
              )}
            </>
          ) : (
            <p style={{ margin: 0 }}>{progress.compareEmpty}</p>
          )}
          {progress.oneFix && <p style={{ margin: 0 }}><strong>One fix. </strong>{plainReportText(progress.oneFix)}</p>}
          <h3 style={{ ...HEADING, margin: 0, fontSize: 15, color: '#F0E2BE' }}>One Fix phase</h3>
          {previousStill && currentStill ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <figure style={{ margin: 0 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previousStill.url} alt={`${previousStill.label} previous session`} style={{ width: '100%', borderRadius: 8, background: '#0A1024' }} />
                <figcaption style={{ fontSize: 12, color: 'rgba(255,255,255,0.78)' }}>Previous. {previousStill.label}</figcaption>
              </figure>
              <figure style={{ margin: 0 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={currentStill.url} alt={`${currentStill.label} this session`} style={{ width: '100%', borderRadius: 8, background: '#0A1024' }} />
                <figcaption style={{ fontSize: 12, color: 'rgba(255,255,255,0.78)' }}>This session. {currentStill.label}</figcaption>
              </figure>
              <p style={{ gridColumn: '1 / -1', margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.78)' }}>Same phase on both clips. {plainReportText(progress.oneFix ?? 'Compare the body position at this phase.')}</p>
            </div>
          ) : (
            <p style={{ margin: 0 }}>Stills not available for this older clip.</p>
          )}
          <h3 style={{ ...HEADING, margin: 0, fontSize: 15, color: '#F0E2BE' }}>Last five clips of this kind</h3>
          {progress.progressionEmpty ? (
            <p style={{ margin: 0 }}>{progress.progressionEmpty}</p>
          ) : (
            <ol style={{ margin: 0, paddingLeft: 18 }}>
              {[...progress.clips].reverse().map((c, i) => {
                const thumb = thumbs ? thumbs[progress.clips.length - 1 - i] : null;
                return (
                  <li key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb.url} alt={`${thumb.label} still`} width={40} height={40} style={{ objectFit: 'cover', borderRadius: 6, background: '#0A1024' }} />
                    ) : null}
                    <span>{dayLabel(c.createdAt)}: mark {Math.round(c.overall)}</span>
                  </li>
                );
              })}
            </ol>
          )}
          {progress.trend && !progress.progressionEmpty && <p style={{ margin: 0 }}>{plainReportText(progress.trend.text)}</p>}
        </>
      )}
      <DownloadReportButton href={`/api/reports/session-progress?${q.toString()}`} filename="shiftup-session-progress.pdf" label="Download report" />
    </section>
  );
}
