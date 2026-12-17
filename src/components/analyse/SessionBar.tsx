'use client';

import { Flag, Plus } from 'lucide-react';

/** Slim V6 bar shown while a technique session is open: how many balls, add another, or end it. */
export function SessionBar({ balls, ending, busy, onAdd, onEnd }: { balls: number; ending: boolean; busy: boolean; onAdd: () => void; onEnd: () => void }) {
  return (
    <div role="group" aria-label="Session" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2"
      style={{ borderColor: 'rgba(198,255,26,0.3)', background: '#121A36' }}>
      <p className="text-sm font-semibold text-white" aria-live="polite">Session · {balls} {balls === 1 ? 'ball' : 'balls'}</p>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onAdd} disabled={busy || ending}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 text-sm font-medium text-white hover:border-[#C6FF1A]/60 disabled:cursor-not-allowed disabled:opacity-50" style={{ minHeight: 40 }}>
          <Plus aria-hidden size={16} /> Add ball / video
        </button>
        <button type="button" onClick={onEnd} disabled={busy || ending || balls === 0}
          className="inline-flex items-center gap-1.5 rounded-full px-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50" style={{ minHeight: 40, background: '#C6FF1A', color: '#0A1024' }}>
          <Flag aria-hidden size={16} /> {ending ? 'Ending' : 'End session'}
        </button>
      </div>
    </div>
  );
}
