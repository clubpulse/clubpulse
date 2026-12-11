'use client';

import { useEffect, useState } from 'react';

type Player = { id: number; name: string; role: string; bat: number; bowl: number };
type Status = {
  note: string | null;
  canStart: boolean;
  season: null | {
    match: number;
    matches: number;
    over: boolean;
    canPlayToday: boolean;
    opponent: { name: string; level: string } | null;
    squad: Player[];
    suggested: number[];
    reports: Array<{ opponent: string; yourScore: number; theirScore: number; won: boolean; tied: boolean; note: string }>;
    table: Array<{ name: string; played: number; won: number; points: number; you: boolean }>;
    place: number;
  };
};

export function ManagerPlay() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [plan, setPlan] = useState('balanced');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    fetch('/api/games/manager').then((r) => r.json().then((body) => ({ ok: r.ok, body }))).then(({ ok, body }) => {
      if (!live) return;
      if (!ok) setError(body.error ?? 'Could not load Season Manager.');
      else { setStatus(body); setPicked(body.season?.suggested ?? []); setError(null); }
    }).catch(() => { if (live) setError('Could not load Season Manager.'); });
    return () => { live = false; };
  }, []);

  async function start() {
    setBusy(true);
    const res = await fetch('/api/games/manager', { method: 'POST' });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) { setError(body.error ?? 'Could not start a season.'); return; }
    setStatus(body);
    setPicked(body.season?.suggested ?? []);
  }

  function toggle(id: number) {
    setPicked((cur) => cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= 11 ? cur : [...cur, id]);
  }

  async function play() {
    setBusy(true);
    const res = await fetch('/api/games/manager/play', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ xi: picked, plan }) });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) { setError(body.error ?? 'Could not play that match.'); return; }
    setStatus(body.status);
    setPicked(body.status?.season?.suggested ?? []);
  }

  if (!status && !error) return <p>Loading…</p>;
  const season = status?.season;
  const last = season?.reports[season.reports.length - 1];
  return (
    <div>
      <h1>Season Manager</h1>
      {error && <p role="alert">{error}</p>}
      {status?.note && <p>{status.note}</p>}
      {!season && <button type="button" disabled={busy || !status?.canStart} onClick={start}>Start a season</button>}
      {season && (
        <>
          <p>Match {season.match} of {season.matches}{season.opponent ? ` · ${season.opponent.name} (${season.opponent.level})` : ''} · place {season.place}</p>
          {last && <p>Last result: {last.won ? 'Won' : last.tied ? 'Tied' : 'Lost'} against {last.opponent}, {last.yourScore} to {last.theirScore}. {last.note}</p>}
          {season.canPlayToday && (
            <>
              <p>Pick 11. {picked.length} selected.</p>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {season.squad.map((p) => (
                  <li key={p.id}>
                    <label>
                      <input type="checkbox" checked={picked.includes(p.id)} onChange={() => toggle(p.id)} /> {p.name} · {p.role} · bat {p.bat} bowl {p.bowl}
                    </label>
                  </li>
                ))}
              </ul>
              <label>Plan <select value={plan} onChange={(e) => setPlan(e.target.value)}><option value="steady">Steady</option><option value="balanced">Balanced</option><option value="attack">Attack</option></select></label>
              <div><button type="button" disabled={busy || picked.length !== 11} onClick={play}>Play today&apos;s match</button></div>
            </>
          )}
          {season.over && status.canStart && <button type="button" disabled={busy} onClick={start}>Start another season</button>}
          <h2>Table</h2>
          <ol>{season.table.map((row) => <li key={row.name}>{row.you ? 'You' : row.name} · {row.points} pts</li>)}</ol>
        </>
      )}
    </div>
  );
}
