'use client';

// New contest: who you play, whether you bowl or bat, how many balls, which format. The format sets how strict wides are.
import { LOCAL_NOTE } from '@/lib/net-lab/contest/copy';
import { SESSION_BALLS } from '@/lib/net-lab/contest/session';
import { FORMAT_KEYS, FORMAT_LABEL, FORMAT_NOTE, type FormatKey } from '@/lib/net-lab/contest/view';
import { BallIcon, BatIcon } from './Icons';
import { card, eyebrow, primary } from './NetLabShell';

export type Role = 'bowler' | 'batter';
const chip = (on: boolean) => `min-h-[48px] flex-1 rounded-full px-4 font-bold transition-colors duration-150 ${on ? 'bg-[#C6FF1A] text-[#0A1024]' : 'bg-[#121A36] text-white'}`;

export function NewContestScreen({ opponentName, hasOpponent, role, onRole, total, onTotal, format, onFormat, onNext }: {
  opponentName?: string | null; hasOpponent: boolean; role: Role; onRole: (r: Role) => void; total: number; onTotal: (n: number) => void;
  format: FormatKey; onFormat: (f: FormatKey) => void; onNext: () => void;
}) {
  return (
    <div className="space-y-4 lg:mx-auto lg:max-w-xl">
      <section className={card} aria-label="Opponent">
        <p className={eyebrow}>Opponent</p>
        <p className="mt-1 text-xl font-extrabold">{hasOpponent ? opponentName ?? 'Your opponent' : 'On this device only'}</p>
        {!hasOpponent && <p className="mt-1 text-sm text-[#F0E2BE]">{LOCAL_NOTE}</p>}
      </section>
      <fieldset className={card}><legend className="sr-only">You are</legend>
        <p className={eyebrow}>You are the</p>
        <div role="radiogroup" className="mt-2 grid grid-cols-2 gap-3">
          {(['bowler', 'batter'] as const).map((r) => (
            <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => onRole(r)} className={`${chip(role === r)} flex items-center justify-center gap-2 text-lg`}>
              {r === 'bowler' ? <BallIcon size={24} /> : <BatIcon size={24} />}{r === 'bowler' ? 'Bowler' : 'Batter'}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className={card}><legend className="sr-only">Balls</legend>
        <p className={eyebrow}>Balls</p>
        <div role="radiogroup" className="mt-2 flex gap-3">{SESSION_BALLS.map((n) => <button key={n} type="button" role="radio" aria-checked={total === n} onClick={() => onTotal(n)} className={chip(total === n)}>{n}</button>)}</div>
      </fieldset>
      <fieldset className={card}><legend className="sr-only">Format</legend>
        <p className={eyebrow}>Format</p>
        <div role="radiogroup" className="mt-2 flex gap-3">{FORMAT_KEYS.map((f) => <button key={f} type="button" role="radio" aria-checked={format === f} onClick={() => onFormat(f)} className={chip(format === f)}>{FORMAT_LABEL[f]}</button>)}</div>
        <p className="mt-2 text-sm text-[#8A93B2]">{FORMAT_NOTE[format]}</p>
      </fieldset>
      <button type="button" onClick={onNext} className={primary}>Next: set the field</button>
    </div>
  );
}
