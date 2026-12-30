'use client';

import '@/components/phase08/p8.css';

import '@/components/phase09c/p9c.css';
// For a coach: the players they work with, and each one's technique progress. Opening a player
// shows, for each kind of analysis they have saved, the latest against the one before and the
// run across their recent sessions.

import { useEffect, useState } from 'react';
import { ComparisonPanel } from '@/components/analyse/ComparisonPanel';
import type { Progress } from '@/lib/analysis/compare';

export type Player = { id: string; name: string; sessions: number };
export type Loaded = { state: 'loading' } | { state: 'ready'; progress: Progress[] } | { state: 'error'; message: string };

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export function PlayersProgress({ embedded = false, only, fixture }: { embedded?: boolean; only?: string; fixture?: Player[] } = {}) {
  const [players, setPlayers] = useState<Player[] | null>(fixture ?? null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Record<string, Loaded>>({});

  useEffect(() => {
    if (only || fixture) return; // one student's own progress: opened below, no roster needed
    fetch('/api/analysis/player-progress')
      .then((r) => { if (!r.ok) throw new Error('unavailable'); return r.json(); })
      .then((d: { players?: Player[] }) => setPlayers(d.players ?? []))
      .catch(() => { setFailed(true); setPlayers([]); });
  }, [only, fixture]);

  const toggle = (id: string) => {
    if (open === id) return setOpen(null);
    setOpen(id);
    if (loaded[id]?.state === 'ready') return;
    setLoaded((l) => ({ ...l, [id]: { state: 'loading' } }));
    fetch(`/api/analysis/player-progress?player=${id}`)
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (!r.ok) throw new Error(d?.error ?? 'Could not load this player.');
        setLoaded((l) => ({ ...l, [id]: { state: 'ready', progress: d.progress as Progress[] } }));
      })
      .catch((e: Error) => setLoaded((l) => ({ ...l, [id]: { state: 'error', message: e.message } })));
  };

  // A single student, opened straight from a Reviews or Students row
  useEffect(() => {
    if (!only) return;
    fetch(`/api/analysis/player-progress?player=${encodeURIComponent(only)}`)
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (!r.ok) throw new Error(d?.error ?? 'Could not load this student.');
        setLoaded((l) => ({ ...l, [only]: { state: 'ready', progress: d.progress as Progress[] } }));
      })
      .catch((e: Error) => setLoaded((l) => ({ ...l, [only]: { state: 'error', message: e.message } })));
  }, [only]);

  return (
    <PlayersProgressView
      only={only}
      embedded={embedded}
      players={players}
      failed={failed}
      open={open}
      loaded={loaded}
      onToggle={toggle}
    />
  );
}

const Progress9c = ({ g }: { g: Progress }) => (
  <div className="p9c-progress-kind" style={{ marginTop: 6 }}>
    <p style={{ margin: '10px 0 -12px', fontSize: 14, fontWeight: 700, color: '#101211' }}>
      {g.kind}
      <span style={{ fontWeight: 400, color: '#3d4440', fontVariantNumeric: 'tabular-nums' }}>
        {' '}· latest {g.overall}/100{g.when ? ` on ${day(g.when)}` : ''} · {g.sessions} saved
      </span>
    </p>
    <ComparisonPanel comparison={g.comparison} trend={g.trend} title={g.comparison ? `Latest against the one before${g.comparison.when ? ` · ${day(g.comparison.when)}` : ''}` : 'Only one saved so far'} />
  </div>
);

function Detail({ state, who }: { state: Loaded | undefined; who: string }) {
  if (!state || state.state === 'loading') return <p className="p9c-note" data-kind="loading" role="status">Loading progress…</p>;
  if (state.state === 'error') return <p className="p9c-note" role="alert">{state.message}</p>;
  if (state.progress.length === 0) return <p className="p9c-note">{who} has not saved a technique analysis yet.</p>;
  return <>{state.progress.map((g) => <Progress9c key={g.kind} g={g} />)}</>;
}

/** Presentation only: every state arrives as a prop so loading, empty and unavailable can be reviewed on their own. */
export function PlayersProgressView({ only, embedded = false, players, failed = false, open, loaded, onToggle }: {
  only?: string; embedded?: boolean; players: Player[] | null; failed?: boolean; open: string | null; loaded: Record<string, Loaded>; onToggle: (id: string) => void;
}) {
  if (only) {
    return (
      <section className="p8-coach p9c" data-tone="coach">
        <Detail state={loaded[only]} who="This student" />
      </section>
    );
  }
  return (
    <section className="p8-coach p9c" data-tone="coach" style={{ marginTop: embedded ? 0 : 28 }}>
      {!embedded && (
        <header className="p9c-head">
          <h2>Players&apos; progress</h2>
          <p>Technique analyses saved by players you have a confirmed or completed session with.</p>
        </header>
      )}

      {players === null && (
        <div className="p9c-plate p9c-note" data-kind="loading" role="status" aria-live="polite">
          <b>Loading your players</b>
          <span className="p9c-skel" style={{ width: '70%' }} /><span className="p9c-skel" style={{ width: '50%' }} />
        </div>
      )}
      {players?.length === 0 && failed && (
        <p className="p9c-plate p9c-note" role="alert"><b>Players could not be loaded</b>Your players are not shown because the list did not load. Refresh the page to try again.</p>
      )}
      {players?.length === 0 && !failed && (
        <p className="p9c-plate p9c-note"><b>No players yet</b>A player appears here once you confirm a session with them.</p>
      )}

      <div className="p9c-list">
        {players?.map((p) => {
          const isOpen = open === p.id;
          return (
            <div key={p.id} className="p9c-player">
              <button type="button" className="p9c-row-btn" onClick={() => onToggle(p.id)} aria-expanded={isOpen}>
                <span>
                  <b>{p.name}</b>
                  <small>{p.sessions} {p.sessions === 1 ? 'session' : 'sessions'}</small>
                </span>
                <span className="side" style={{ color: '#10251E', fontWeight: 700 }}>{isOpen ? 'Hide' : 'Open'}</span>
              </button>
              {isOpen && <div className="p9c-row-body"><Detail state={loaded[p.id]} who={p.name} /></div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
