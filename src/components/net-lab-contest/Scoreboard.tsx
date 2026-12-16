// The live scoreboard: runs, wickets, extras and the balls so far, one chip each. Extras are bowled again, so only legal balls fill the over.
import { ballLabel, type ScoredBall, type SessionStats } from '@/lib/net-lab/contest/session';

export function Scoreboard({ balls, stats, total }: { balls: ScoredBall[]; stats: SessionStats; total: number }) {
  return (
    <section aria-label="Scoreboard" className="rounded-2xl bg-[#0F1730] p-4 text-white ring-1 ring-white/10">
      <div className="flex items-end justify-between">
        <p className="text-5xl font-extrabold leading-none" style={{ fontFamily: 'var(--font-syne, inherit)' }}>
          {stats.runs}<span className="text-[#F8509A]">/{stats.wickets}</span>
        </p>
        <p className="text-right text-sm text-[#8A93B2]">
          {stats.legalBalls} of {total} balls<br />{stats.extras} extra{stats.extras === 1 ? '' : 's'}
        </p>
      </div>
      <ol className="mt-3 flex flex-wrap gap-2" aria-label="Ball by ball">
        {balls.map((b) => {
          const wicket = b.call.wicket, extra = b.call.extras.noBall || b.call.extras.wide;
          return (
            <li key={b.index} className="nlc-pop min-w-[40px] rounded-full px-3 py-2 text-center text-sm font-bold"
              style={{ background: wicket ? '#D0112B' : extra ? '#2A3358' : b.call.runsOffBat >= 4 ? '#F8509A' : '#121A36', color: '#fff' }}>
              {ballLabel(b.call)}
            </li>
          );
        })}
        {Array.from({ length: stats.ballsLeft }).map((_, i) => <li key={`l${i}`} aria-hidden className="min-w-[40px] rounded-full border border-dashed border-white/20 px-3 py-2 text-center text-sm text-white/30">·</li>)}
      </ol>
    </section>
  );
}
