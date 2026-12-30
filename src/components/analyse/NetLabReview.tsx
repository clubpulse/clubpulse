'use client';

// The Net Lab review workspace. Presentation only: the session, the selected ball and every handler arrive as props from
// NetLabClient, which keeps all reading, saving and scoring. Nothing is calculated here except choosing what to show.

import { useState } from 'react';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import type { NetLabBall, NetLabSession, RunValue } from '@/lib/net-lab/model';
import { PitchMap, WagonWheel } from '@/components/analyse/NetLabDiagrams';
import { DownloadReportButton } from '@/components/reports/DownloadReportButton';

const RUN_CHOICES: RunValue[] = [0, 1, 2, 3, 4, 6];

function stateLabel(state: NetLabBall['state']) {
  if (state === 'pending') return 'Waiting';
  if (state === 'processing') return 'Reading';
  if (state === 'manual') return 'Set the runs';
  return 'Read';
}

function stateCopy(state: NetLabBall['state']) {
  if (state === 'pending') return 'Waiting for the tracker. You can set the runs.';
  if (state === 'processing') return 'Reading this ball.';
  if (state === 'manual') return 'Set the runs for this ball. Speed, line and length appear when the tracker has read it.';
  return 'Simulated and projected from the clip.';
}

const speed = (v: number | null) => (v === null ? 'Not yet' : `${v} km/h`);

export type NetLabReviewProps = {
  session: NetLabSession;
  selected: string | null;
  onSelect: (id: string) => void;
  onRuns: (ball: NetLabBall, runs: RunValue) => void;
  onWicket: (ball: NetLabBall) => void;
  onRecordNext: () => void;
  onSessions: () => void;
  onRemove: (what: 'ball' | 'session') => void;
  armed: 'session' | 'ball' | null;
};

export function NetLabReview({ session, selected, onSelect, onRuns, onWicket, onRecordNext, onSessions, onRemove, armed }: NetLabReviewProps) {
  const [view, setView] = useState<'pitch' | 'wagon'>('pitch');
  const current = session.balls.find((b) => b.id === selected) ?? null;
  const sc = session.score;
  return (
    <div className="v8-nl v8-studio">
      <header className="v8-nl-head">
        <p className="v8-eyebrow" data-tone="amber">Net Lab</p>
        <h2 className="v8-nl-title">Session review</h2>
      </header>
      <dl className="v8-nl-score" aria-label="Scorecard">
        <div><dt>Runs</dt><dd className="v8-num">{sc.runs}</dd></div>
        <div><dt>Wickets</dt><dd className="v8-num">{sc.wickets}</dd></div>
        <div><dt>Overs</dt><dd className="v8-num">{sc.overs}</dd></div>
        <div><dt>Run rate</dt><dd className="v8-num">{sc.runRate}</dd></div>
      </dl>

      <section className="v8-nl-player" aria-label="Selected ball clip">
        {current?.clipUrl ? (
          <video src={current.clipUrl} controls playsInline preload="metadata" aria-label={`${current.label} clip`} />
        ) : (
          <div className="v8-nl-player-empty" role="status">
            <p>{current ? 'No clip is stored for this ball. The scorecard and diagrams still stand.' : 'Choose a ball to see its clip.'}</p>
          </div>
        )}
        <div className="v8-nl-marks" aria-hidden>
          {session.balls.map((ball) => <i key={ball.id} data-on={ball.id === selected ? 'true' : undefined} data-wicket={ball.wicket ? 'true' : undefined} />)}
        </div>
      </section>

      <div className="v8-nl-body">
        <div className="v8-nl-main">
          <div className="v8-nl-switch" role="tablist" aria-label="Diagram">
            <button type="button" role="tab" aria-selected={view === 'pitch'} onClick={() => setView('pitch')}>Pitch map</button>
            <button type="button" role="tab" aria-selected={view === 'wagon'} onClick={() => setView('wagon')}>Wagon wheel</button>
          </div>
          <div className="v8-nl-diagrams">
            <div className="v8-nl-diagram" data-on={view === 'pitch'}><PitchMap balls={session.balls} hand={session.handedness} selected={selected} onSelect={onSelect} /></div>
            <div className="v8-nl-diagram" data-on={view === 'wagon'}><WagonWheel balls={session.balls} hand={session.handedness} selected={selected} onSelect={onSelect} /></div>
          </div>

          <div className="v8-nl-balls" role="group" aria-label="Ball by ball">
            {session.balls.length === 0 && <p className="v8-nl-quiet">No balls yet.</p>}
            {session.balls.map((ball) => (
              <button key={ball.id} type="button" onClick={() => onSelect(ball.id)} aria-pressed={ball.id === selected} className="v8-nl-ball" data-wicket={ball.wicket}>
                <strong>{ball.label}</strong>
                <span style={{ color: ball.wicket ? '#F87171' : ball.colour }}>{ball.wicket ? 'Wicket' : `${ball.scoredRuns} ${ball.scoredRuns === 1 ? 'run' : 'runs'}`}</span>
                <small>{stateLabel(ball.state)}</small>
              </button>
            ))}
          </div>
        </div>

        <aside className="v8-nl-side" aria-label="Selected ball">
          {current ? (
            <>
              <p className="v8-eyebrow" data-tone="amber">{current.label}</p>
              <p className="v8-nl-headline">{current.wicket ? 'Wicket' : `${current.scoredRuns} ${current.scoredRuns === 1 ? 'run' : 'runs'}`}</p>
              <p className="v8-nl-quiet">{current.note ?? stateCopy(current.state)}</p>
              {current.ballSpeedKph !== null && <p className="v8-nl-quiet">Estimated pace is the instantaneous speed at release, from the pitch calibration and the video tracking. Not radar-validated. A range and confidence are not stored for this ball.</p>}
              <dl className="v8-nl-facts">
                <div><dt>Estimated pace at release</dt><dd className="v8-num">{speed(current.ballSpeedKph)}</dd></div>
                <div><dt>Shot speed</dt><dd className="v8-num">{speed(current.shotSpeedKph)}</dd></div>
                <div><dt>Line</dt><dd>{current.lineLabel ?? 'Not yet'}</dd></div>
                <div><dt>Length</dt><dd>{current.lengthLabel ?? 'Not yet'}</dd></div>
                <div><dt>Projected runs</dt><dd className="v8-num">{current.projectedRuns === null ? 'Not yet' : String(current.projectedRuns)}</dd></div>
              </dl>
              <div>
                <p className="v8-nl-label">Runs</p>
                <div className="v8-nl-chips">
                  {RUN_CHOICES.map((n) => {
                    const on = (current.runs ?? current.scoredRuns) === n;
                    return <button key={n} type="button" aria-pressed={on} onClick={() => onRuns(current, n)}>{n}</button>;
                  })}
                </div>
              </div>
              <div className="v8-nl-actions">
                {current.clipUrl && <Link href={`/net-lab-replay/${current.id}`} className="v8-btn" data-variant="primary">Replay this ball</Link>}
                <button type="button" className="v8-btn" data-variant={current.wicket ? 'primary' : 'ghost'} onClick={() => onWicket(current)}>{current.wicket ? 'Wicket marked' : 'Mark wicket'}</button>
                <button type="button" className="v8-nl-danger" onClick={() => onRemove('ball')}><Trash2 size={14} aria-hidden /> {armed === 'ball' ? 'Tap again to delete this ball' : 'Delete this ball'}</button>
              </div>
            </>
          ) : (
            <p className="v8-nl-quiet">Choose a ball on the pitch map, the wagon wheel or the strip to see its detail.</p>
          )}
        </aside>
      </div>

      <div className="v8-nl-foot">
        <DownloadReportButton href={`/api/reports/net-lab?session=${encodeURIComponent(session.id)}`} filename="shiftup-net-lab.pdf" />
        {!session.full && <button type="button" className="v8-btn" data-variant="primary" onClick={onRecordNext}>Record next ball</button>}
        <button type="button" className="v8-btn" data-variant="ghost" onClick={onSessions}>Sessions</button>
        <button type="button" className="v8-nl-danger" onClick={() => onRemove('session')}><Trash2 size={14} aria-hidden /> {armed === 'session' ? 'Tap again to delete the session' : 'Delete session'}</button>
      </div>
    </div>
  );
}
