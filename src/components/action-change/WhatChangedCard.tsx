'use client';

import type { ActionChangeResult, Finding } from '@/lib/action-change/compare';

type Props = {
  result: ActionChangeResult;
  /** Jump the clip to a moment, in seconds. */
  onSeek?: (time: number) => void;
};

const card = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, padding: 16, color: '#F4F2EC' } as const;
const quiet = { color: 'rgba(244,242,236,0.6)', fontSize: 13 } as const;

function clock(time: number): string {
  const m = Math.floor(time / 60);
  const s = time - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function FindingRow({ finding, onSeek }: { finding: Finding; onSeek?: (time: number) => void }) {
  return (
    <li style={{ listStyle: 'none', padding: '10px 0', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
      <div style={{ fontWeight: 600 }}>{finding.title}</div>
      <div style={{ ...quiet, marginTop: 2 }}>{finding.detail}</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
        {finding.frames.map((frame) => (
          <button
            key={`${frame.source}-${frame.frame}`}
            type="button"
            onClick={() => onSeek?.(frame.time)}
            disabled={!onSeek || frame.source === 'baseline'}
            title={frame.source === 'baseline' ? 'A moment from one of your baseline clips' : 'Jump to this moment in your clip'}
            style={{ background: 'transparent', border: '1px solid rgba(239,200,74,0.5)', color: '#EFC84A', borderRadius: 999, padding: '4px 10px', fontSize: 12, cursor: onSeek && frame.source === 'clip' ? 'pointer' : 'default', opacity: frame.source === 'baseline' ? 0.7 : 1 }}
          >
            {frame.label} · {clock(frame.time)}
          </button>
        ))}
      </div>
    </li>
  );
}

/** Up to three plain-English changes from the player's own baseline, each linked to the frames, plus a load note when one applies. */
export function WhatChangedCard({ result, onSeek }: Props) {
  if (result.status === 'skipped') {
    return (
      <section aria-label="What changed" style={card}>
        <h3 style={{ margin: 0, fontSize: 16 }}>What changed</h3>
        <p style={{ ...quiet, marginBottom: 0 }}>Not compared. {result.reason}</p>
      </section>
    );
  }
  return (
    <section aria-label="What changed" style={card}>
      <h3 style={{ margin: 0, fontSize: 16 }}>What changed</h3>
      <p style={{ ...quiet, margin: '4px 0 0' }}>
        Compared with your {result.baselineClips} baseline clips. {result.checked} measures checked.
      </p>
      {result.findings.length === 0 ? (
        <p style={{ margin: '12px 0 0' }}>Nothing moved beyond your usual variation.</p>
      ) : (
        <ul style={{ margin: '10px 0 0', padding: 0 }}>
          {result.findings.map((finding) => <FindingRow key={finding.metric} finding={finding} onSeek={onSeek} />)}
        </ul>
      )}
      {result.loadNote && (
        <div role="note" style={{ marginTop: 12, padding: 12, borderRadius: 10, background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.4)', fontSize: 13 }}>
          <strong>Load note.</strong> {result.loadNote.text}
        </div>
      )}
      {result.notChecked.length > 0 && (
        <details style={{ marginTop: 12 }}>
          <summary style={{ ...quiet, cursor: 'pointer' }}>{result.notChecked.length} not checked</summary>
          <ul style={{ ...quiet, margin: '6px 0 0', paddingLeft: 18 }}>
            {result.notChecked.map((n) => <li key={n.metric}>{n.label}: {n.reason}</li>)}
          </ul>
        </details>
      )}
      <p style={{ ...quiet, fontSize: 12, marginBottom: 0 }}>{result.note}</p>
    </section>
  );
}
