'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Shot } from '../pillars/shared';

// The four coaching tools, each with its own visual in one shared frame. The active tool drives the frame (tabs pattern:
// arrow keys, Home and End move between tools; the panel crossfades and the fade is switched off under reduced motion).
// All names and statuses are example data and are labelled as such.

type Tool = { t: string; b: string; v: ReactNode };

const Row = ({ a, b, tag, tone }: { a: string; b: string; tag: string; tone?: 'ok' | 'wait' | 'quiet' }) => (
  <li className="ct-row"><span className="ct-av" aria-hidden="true">{a.slice(-1)}</span><span className="ct-who"><b>{a}</b><small>{b}</small></span><span className="ct-tag" data-tone={tone ?? 'quiet'}>{tag}</span></li>
);

const TOOLS: Tool[] = [
  {
    t: 'Students', b: 'See who has filmed, who needs a review and who has opted in to readiness.',
    v: (
      <div className="ct-card" aria-label="Student list, example data">
        <p className="ct-k">My students</p>
        <ul className="ct-list">
          <Row a="Player A" b="Filmed Sunday, front-foot drive" tag="Needs review" tone="wait" />
          <Row a="Player B" b="Filmed Saturday, pace bowling" tag="Needs review" tone="wait" />
          <Row a="Player C" b="Cue sent, drill assigned" tag="Up to date" tone="ok" />
          <Row a="Player D" b="Shares readiness with you" tag="Readiness on" tone="ok" />
          <Row a="Player E" b="No clip shared yet" tag="No clip" />
        </ul>
      </div>
    ),
  },
  {
    t: '3D Reviews', b: 'Open a shared clip in 2D or 3D, check the ball path and send one coaching cue back.',
    v: (
      <div className="ct-review">
        <Shot shot="video-analysis-pose-adult-player" crop={[0.435, 0.1, 0.285, 0.495]} alt="Pose analysis of a shared clip with head, elbow and knee angles marked" />
        <div className="ct-card ct-cue">
          <p className="ct-k">Your cue</p>
          <p className="ct-cue-text">Keep the head still through the drive.</p>
          <span className="ct-btn" aria-hidden="true">Send cue</span>
        </div>
      </div>
    ),
  },
  {
    t: 'Sessions and Pricing', b: 'Run 1-to-1 bookings and SHIFTUP small-group sessions, and set your two price sheets.',
    v: (
      <div className="ct-card" aria-label="Sessions and price sheets, example data">
        <p className="ct-k">This week</p>
        <ul className="ct-list">
          <li className="ct-slot"><b>Tue</b><span>1-to-1 with Player A</span><em>Booked</em></li>
          <li className="ct-slot"><b>Thu</b><span>Small group, indoor nets</span><em>Open</em></li>
          <li className="ct-slot"><b>Sat</b><span>1-to-1 with Player C</span><em>Booked</em></li>
        </ul>
        <p className="ct-k ct-k2">Price sheets</p>
        <div className="ct-sheets"><span>1-to-1</span><span>Small group</span></div>
      </div>
    ),
  },
  {
    t: 'Messages and Community', b: 'Every junior thread includes the parent. Talk shop with other coaches in Community.',
    v: (
      <div className="ct-card" aria-label="Messages and Community, example data">
        <p className="ct-k">Messages</p>
        <ul className="ct-list">
          <Row a="Player B" b="Thread with parent included" tag="Parent included" tone="ok" />
          <Row a="Player E" b="Adult player, direct thread" tag="Direct" />
        </ul>
        <p className="ct-k ct-k2">Community</p>
        <ul className="ct-list">
          <li className="ct-slot"><b>Coaches</b><span>Talk shop with other coaches</span><em>Open</em></li>
        </ul>
      </div>
    ),
  },
];

export function CoachTools() {
  const [i, setI] = useState(0);
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (e: KeyboardEvent, idx: number) => {
    const n = TOOLS.length;
    const next = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? (idx + 1) % n : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? (idx + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault(); setI(next); refs.current[next]?.focus();
  };
  return (
    <div className="ct">
      <div className="ct-tabs" role="tablist" aria-label="Coaching tools" aria-orientation="vertical">
        {TOOLS.map((t, k) => (
          <button key={t.t} ref={(el) => { refs.current[k] = el; }} role="tab" id={`${base}-t${k}`} aria-selected={i === k} aria-controls={`${base}-p`} tabIndex={i === k ? 0 : -1}
            onClick={() => setI(k)} onKeyDown={(e) => move(e, k)} className="ct-tab">
            <span className="n">0{k + 1}</span>
            <span><b>{t.t}</b><small>{t.b}</small></span>
          </button>
        ))}
      </div>
      <div className="ct-frame" role="tabpanel" id={`${base}-p`} aria-labelledby={`${base}-t${i}`}>
        <div className="ct-chrome" aria-hidden="true"><i /><i /><i /><span>{TOOLS[i].t}</span></div>
        <div className="ct-stage" key={i}>{TOOLS[i].v}</div>
        <p className="ct-foot">Example data. Names are placeholders.</p>
      </div>
    </div>
  );
}
