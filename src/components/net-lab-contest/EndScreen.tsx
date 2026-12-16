'use client';

// Contest over: the winner banner, four tiles, runs per ball, the pitch map and the 3D wagon wheel, then Rematch and Share.
import { pitchMap, wagonWheel, type PlayedBall, type SessionStats, type Verdict } from '@/lib/net-lab/contest/session';
import { shotPoints } from '@/lib/net-lab/contest/view';
import { Ground3D } from './Ground3D';
import { TrophyIcon } from './Icons';
import { card, eyebrow, ghost } from './NetLabShell';
import { PitchMap } from './PitchMap';

export function EndScreen({ stats, verdict, points, balls, bowlerName, batterName, boundary, youAre, onRematch, onShare }: {
  stats: SessionStats; verdict: Verdict; points: { bowler: number; batter: number }; balls: PlayedBall[]; bowlerName: string; batterName: string; boundary?: number;
  youAre?: 'bowler' | 'batter'; onRematch: () => void; onShare?: () => void;
}) {
  const win = verdict.winner;
  const youWon = youAre != null && win === youAre;
  const banner = win === 'draw' ? 'Level' : youAre ? (youWon ? 'You win' : 'You lose') : `${win === 'bowler' ? bowlerName : batterName} wins`;
  const tiles: Array<[string, string]> = [['Runs', `${stats.runs}`], ['Dot ball', `${stats.dotPercent}%`], ['Boundaries', `${stats.boundaries}`], ['Wickets', `${stats.wickets}`]];
  const per = balls.filter((b) => b.call.outcome !== 'wide' && b.call.outcome !== 'no-ball').map((b) => b.call.totalRuns);
  const max = Math.max(1, ...per);
  const shots = balls.filter((b) => b.call.flight).map((b) => ({ points: shotPoints(b.call, 24), runs: b.call.runsOffBat, outcome: b.call.outcome })).filter((s) => s.points.length);
  void wagonWheel;
  return (
    <div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
      <div className="space-y-4">
        <section className={`${card} text-center`} aria-label="Result">
          <p className={eyebrow}>Contest over</p>
          <div className="mt-2 flex items-center justify-center gap-3 text-[#C6FF1A]"><TrophyIcon size={34} /><h2 className="text-4xl font-extrabold" style={{ fontFamily: 'var(--font-syne, inherit)' }}>{banner}</h2></div>
          <p className="mt-2 text-sm text-[#F0E2BE]">{stats.runs} runs, {stats.wickets} wicket{stats.wickets === 1 ? '' : 's'}, {stats.legalBalls} balls. Par was {verdict.par}. Points: {bowlerName} {points.bowler}, {batterName} {points.batter}.</p>
        </section>
        <dl className="grid grid-cols-2 gap-3">{tiles.map(([k, v]) => <div key={k} className={card}><dt className={eyebrow}>{k}</dt><dd className="text-3xl font-extrabold">{v}</dd></div>)}</dl>
        <section className={card} aria-label="Runs per ball">
          <p className={eyebrow}>Runs per ball</p>
          <div className="mt-3 flex h-28 items-end gap-2">{per.map((r, i) => <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><div className="w-full rounded-t-md" style={{ height: `${Math.max(4, (r / max) * 85)}%`, background: r >= 4 ? '#F8509A' : r > 0 ? '#C6FF1A' : '#2A3358' }} /><span className="text-[10px] text-[#8A93B2]">{i + 1}</span></div>)}</div>
        </section>
      </div>
      <div className="space-y-4">
        <section className={card}><p className={eyebrow}>Pitch map</p><div className="mt-2"><PitchMap balls={pitchMap(balls)} size="large" /></div></section>
        <section className={card}><p className={eyebrow}>Wagon wheel</p><div className="mt-2"><Ground3D label="Wagon wheel" shots={shots} boundary={boundary} height={300} /></div></section>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onRematch} className="min-h-[52px] rounded-full bg-[#C6FF1A] font-bold text-[#0A1024]">Rematch</button>
          <button type="button" onClick={onShare} className={ghost}>Share</button>
        </div>
      </div>
    </div>
  );
}
