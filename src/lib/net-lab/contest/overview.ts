import 'server-only';
// The read side for Home and Profiles: the signed-in player's finished sessions, as bowler and as batter, with the head to head.
// It reads through the caller's own Supabase client, so RLS decides what comes back: a player sees only sessions they took part in
// (netlab_sessions_select) and the balls and field of those sessions (netlab_is_participant). Nothing is asked for by id from the client.
// The only other read is an opponent's name, by id, for people the player has actually played, with the admin client; first name and
// last initial only.

import type { SupabaseClient } from '@supabase/supabase-js';
import { decide } from './engine';
import type { BestRow, NetLabProfileData, PitchedBall, ShotRow } from './profile-types';
import { isLegalBall } from './session';
import { shotPoints } from './view';
import { OUTCOMES, type BallInput, type Field, type Outcome } from './types';

const SESSION_LIMIT = 50;
const SHOT_LIMIT = 40;
const RECENT_LIMIT = 5;

type SessionRow = { id: string; bowler_id: string; batter_id: string; total_balls: number; result: { winner?: 'bowler' | 'batter' | 'draw' } | null; created_at: string };
type BallRow = { session_id: string; ball_index: number; outcome: string; runs_off_bat: number; total_runs: number; wicket: string | null; evidence: { bounce?: { x: number; y: number } | null } | null; inputs: BallInput | null };
type FieldRow = { session_id: string; fielders: Field['fielders']; boundary_m: number };

const isOutcome = (o: string): o is Outcome => (OUTCOMES as readonly string[]).includes(o);
const one = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

export const shortName = (full: string | null | undefined): string => {
  const parts = (full ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Player';
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0]}.`;
};

export async function loadOverview(db: SupabaseClient, userId: string, names: (ids: string[]) => Promise<Record<string, string>>): Promise<NetLabProfileData | null> {
  const { data: sessionRows } = await db.from('netlab_sessions')
    .select('id, bowler_id, batter_id, total_balls, result, created_at')
    .eq('status', 'done').or(`bowler_id.eq.${userId},batter_id.eq.${userId}`)
    .order('created_at', { ascending: false }).limit(SESSION_LIMIT);
  // Belt and braces on top of RLS: never use a row that does not include this player
  const sessions = ((sessionRows ?? []) as SessionRow[]).filter((s) => s.bowler_id === userId || s.batter_id === userId);
  if (!sessions.length) return null;
  const ids = sessions.map((s) => s.id);

  const [{ data: ballRows }, { data: fieldRows }] = await Promise.all([
    db.from('netlab_balls').select('session_id, ball_index, outcome, runs_off_bat, total_runs, wicket, evidence, inputs').in('session_id', ids).order('ball_index'),
    db.from('netlab_fields').select('session_id, fielders, boundary_m').in('session_id', ids),
  ]);
  const balls = (ballRows ?? []) as BallRow[];
  const fields = new Map(((fieldRows ?? []) as FieldRow[]).map((f) => [f.session_id, f]));
  const bySession = new Map<string, BallRow[]>();
  for (const b of balls) bySession.set(b.session_id, [...(bySession.get(b.session_id) ?? []), b]);

  const opponentOf = (s: SessionRow) => (s.bowler_id === userId ? s.batter_id : s.bowler_id);
  const nameOf = await names([...new Set(sessions.map(opponentOf))]);

  const bowl = { runs: 0, legal: 0, dots: 0, wickets: 0, paceSum: 0, paceN: 0 };
  const bat = { runs: 0, legal: 0, boundaries: 0, outs: 0 };
  const pitched: PitchedBall[] = [];
  const shots: ShotRow[] = [];
  const spells: Array<BestRow & { score: number }> = [];
  const innings: Array<BestRow & { score: number }> = [];
  const h2h = new Map<string, { won: number; lost: number }>();
  const recent: NetLabProfileData['recent'] = [];

  for (const s of sessions) {
    const mine = bySession.get(s.id) ?? [];
    const asBowler = s.bowler_id === userId;
    const opp = nameOf[opponentOf(s)] ?? 'Player';
    const legal = mine.filter((b) => isLegalBall(b.outcome as Outcome)).length;
    const runs = mine.reduce((a, b) => a + b.total_runs, 0);
    const wickets = mine.filter((b) => b.wicket).length;
    const winner = s.result?.winner;
    const won = winner === (asBowler ? 'bowler' : 'batter');
    if (winner && winner !== 'draw') {
      const row = h2h.get(opponentOf(s)) ?? { won: 0, lost: 0 };
      h2h.set(opponentOf(s), won ? { ...row, won: row.won + 1 } : { ...row, lost: row.lost + 1 });
    }
    if (recent.length < RECENT_LIMIT) recent.push({ id: s.id, opponent: opp, won, detail: `${runs}/${wickets} · ${legal} balls` });

    if (asBowler) {
      bowl.runs += runs; bowl.legal += legal; bowl.wickets += wickets;
      bowl.dots += mine.filter((b) => b.outcome === 'dot').length;
      for (const b of mine) {
        const pace = (b.inputs as { delivery?: { paceMs?: number | null } } | null)?.delivery?.paceMs;
        if (typeof pace === 'number') { bowl.paceSum += pace; bowl.paceN += 1; }
        const bn = b.evidence?.bounce;
        if (bn && isOutcome(b.outcome)) pitched.push({ x: bn.x, y: bn.y, outcome: b.outcome });
      }
      spells.push({ title: `v ${opp}`, detail: `${wickets} wicket${wickets === 1 ? '' : 's'}, ${runs} runs, ${legal} balls`, score: wickets * 100 - runs });
    } else {
      const off = mine.reduce((a, b) => a + b.runs_off_bat, 0);
      bat.runs += off; bat.legal += legal; bat.outs += wickets;
      bat.boundaries += mine.filter((b) => b.runs_off_bat >= 4).length;
      innings.push({ title: `v ${opp}`, detail: `${off} off ${legal} balls${wickets ? `, out ${wickets}` : ''}`, score: off * 100 - wickets });
      const f = fields.get(s.id);
      if (f && shots.length < SHOT_LIMIT) {
        const field: Field = { name: 'Session field', fielders: f.fielders };
        for (const b of mine) {
          if (shots.length >= SHOT_LIMIT) break;
          if (!b.inputs || !isOutcome(b.outcome)) continue;
          // The flight is not stored: it is worked out again from the stored inputs and field (the engine is deterministic)
          const call = decide(b.inputs, field, { boundaryRadius: Number(f.boundary_m) });
          const pts = shotPoints(call);
          if (pts.length) shots.push({ points: pts, runs: b.runs_off_bat, outcome: b.outcome });
        }
      }
    }
  }

  const best = (rows: Array<BestRow & { score: number }>): BestRow[] => rows.sort((a, b) => b.score - a.score).slice(0, 3).map(({ title, detail }) => ({ title, detail }));
  const bowlerStats = bowl.legal ? [
    { label: 'Economy', value: one((bowl.runs / bowl.legal) * 6) }, { label: 'Dot %', value: `${Math.round((bowl.dots / bowl.legal) * 100)}%` },
    { label: 'Wickets', value: String(bowl.wickets) }, ...(bowl.paceN ? [{ label: 'Avg pace', value: `${Math.round((bowl.paceSum / bowl.paceN) * 3.6)} km/h` }] : []),
  ] : [];
  const batterStats = bat.legal ? [
    { label: 'Strike rate', value: String(Math.round((bat.runs / bat.legal) * 100)) }, { label: 'Boundaries', value: String(bat.boundaries) },
    { label: 'Runs', value: String(bat.runs) }, { label: 'Dismissals', value: String(bat.outs) },
  ] : [];
  return {
    bowler: { stats: bowlerStats, pitched, best: best(spells) },
    batter: { stats: batterStats, shots, best: best(innings) },
    headToHead: [...h2h.entries()].map(([id, r]) => ({ opponent: nameOf[id] ?? 'Player', record: `${r.won} to ${r.lost}` })),
    recent,
  };
}
