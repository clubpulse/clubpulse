// End of session: who won, runs per ball, dot %, boundaries, wickets, the pitch map, the wagon wheel and the points both players earned.
import { pitchMap, wagonWheel, type PlayedBall, type SessionStats } from '@/lib/net-lab/contest/session';
import type { Verdict } from '@/lib/net-lab/contest/session';
import { PitchMap } from './PitchMap';
import { TrophyIcon } from './Icons';
import { WagonWheel } from './WagonWheel';

export function EndCard({ stats, verdict, points, balls, bowlerName, batterName, boundary }: {
  stats: SessionStats; verdict: Verdict; points: { bowler: number; batter: number }; balls: PlayedBall[]; bowlerName: string; batterName: string; boundary?: number;
}) {
  const headline = verdict.winner === 'draw' ? 'Level' : `${verdict.winner === 'bowler' ? bowlerName : batterName} ${(verdict.winner === 'bowler' ? bowlerName : batterName) === 'You' ? 'win' : 'wins'}`;
  const tiles: Array<[string, string]> = [
    ['Runs per ball', stats.runsPerBall.toFixed(2)], ['Dot balls', `${stats.dotPercent}%`], ['Boundaries', `${stats.boundaries}`], ['Wickets', `${stats.wickets}`],
  ];
  return (
    <section aria-label="Session result" className="space-y-4 rounded-2xl bg-[#0F1730] p-5 text-white ring-1 ring-white/10">
      <div className="flex items-center gap-3 text-[#C6FF1A]">
        <TrophyIcon size={36} />
        <h2 className="text-3xl font-extrabold leading-tight" style={{ fontFamily: 'var(--font-syne, inherit)' }}>{headline}</h2>
      </div>
      <p className="text-sm text-[#F0E2BE]">{stats.runs} runs{stats.extras ? `, ${stats.extras} of them extras` : ''}, {stats.wickets} wicket{stats.wickets === 1 ? '' : 's'}, from {stats.legalBalls} balls. Par was {verdict.par}.</p>
      <dl className="grid grid-cols-2 gap-3">
        {tiles.map(([k, v]) => (
          <div key={k} className="rounded-xl bg-[#121A36] p-3"><dt className="text-[11px] uppercase tracking-wide text-[#8A93B2]">{k}</dt><dd className="text-2xl font-extrabold">{v}</dd></div>
        ))}
      </dl>
      <div className="flex flex-wrap items-start gap-6">
        <div><p className="mb-1 text-[11px] uppercase tracking-wide text-[#8A93B2]">Pitch map</p><PitchMap balls={pitchMap(balls)} size="large" /></div>
        <div><p className="mb-1 text-[11px] uppercase tracking-wide text-[#8A93B2]">Wagon wheel</p><WagonWheel shots={wagonWheel(balls)} boundary={boundary} /></div>
      </div>
      <p className="text-sm text-[#E7EBF8]">Points: {bowlerName} {points.bowler}, {batterName} {points.batter}.</p>
    </section>
  );
}
