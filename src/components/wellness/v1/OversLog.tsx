'use client';
// Overs log: tap + for each over bowled in a match or match-intensity net. Kept on this device, private to the player.
// The week bar shows overs against the target range, in calm colours.
import { useState } from 'react';

const KEY = 'shiftup.overs.v1';
const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);
type Log = Record<string, number>;

function weekTotal(log: Log): number {
  const now = new Date();
  let t = 0;
  for (let i = 0; i < 7; i++) { const d = new Date(now); d.setDate(now.getDate() - i); t += log[dayKey(d)] ?? 0; }
  return t;
}

export function OversLog({ target }: { target: string }) {
  const [log, setLog] = useState<Log>(() => { try { return typeof localStorage === 'undefined' ? {} : (JSON.parse(localStorage.getItem(KEY) ?? '{}') as Log); } catch { return {}; } });
  const save = (n: Log) => { setLog(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* private mode */ } };
  const today = log[dayKey()] ?? 0;
  const week = weekTotal(log);
  const [lo, hi] = target.split('-').map(Number);
  const pct = Math.min(100, Math.round((week / hi) * 100));
  const inRange = week >= lo && week <= hi;
  return (
    <div style={{ display: 'grid', gap: 10 }} data-overs-log>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button type="button" aria-label="Remove an over" disabled={today === 0} onClick={() => save({ ...log, [dayKey()]: Math.max(0, today - 1) })} style={{ width: 48, height: 48, borderRadius: 12, border: '1px solid rgba(255,255,255,0.3)', background: 'transparent', color: '#fff', fontSize: 22 }}>-</button>
        <div style={{ flex: 1, textAlign: 'center' }}><strong style={{ fontSize: 28 }}>{today}</strong><br /><span style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>overs today</span></div>
        <button type="button" aria-label="Add an over" onClick={() => save({ ...log, [dayKey()]: today + 1 })} style={{ width: 48, height: 48, borderRadius: 12, border: 0, background: '#C6FF1A', color: '#0A1024', fontSize: 22, fontWeight: 800 }}>+</button>
      </div>
      <div role="img" aria-label={`${week} overs in the last 7 days. Target ${target}.`} style={{ height: 10, borderRadius: 999, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: inRange ? '#C6FF1A' : '#F0E2BE', transition: 'width 240ms ease' }} />
      </div>
      <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>{week} overs in the last 7 days. Target range {target}.</p>
    </div>
  );
}
