// The DRS view for bowled, LBW and wide: the pitch from a broadcast camera behind the bowler's end, the ball falling to the pitch and
// rising to the pad or stumps, the wide guidelines, and for LBW a stumps inset with the verdict colour.

import { useId } from 'react';
import { STUMP_HALF_WIDTH, STUMP_HEIGHT, PITCH_LENGTH, POPPING_CREASE_OFFSET } from '@/lib/net-lab/contest/constants';
import type { BallCall, Format } from '@/lib/net-lab/contest/types';
import { drsCamera, drsSamples, drsTrack, toPath, toPoints } from '@/lib/net-lab/contest/view';

export function DrsView({ call, wideOffM = 1.0, wideLegM = 0.6 }: { call: Pick<BallCall, 'outcome' | 'review' | 'evidence'>; wideOffM?: Format['wideOffM']; wideLegM?: Format['wideLegM'] }) {
  const uid = useId().replace(/:/g, '');
  const track = drsTrack(call);
  if (!track) return null;
  const P = drsCamera();
  const { pre, post } = drsSamples(track);
  const line = (a: typeof pre) => toPath(a.map((q) => P(q.x, q.h, q.z)));
  const g = (x: number, z: number) => P(x, 0, z);
  const pitch = toPoints([g(-1.52, 0), g(1.52, 0), g(1.52, PITCH_LENGTH), g(-1.52, PITCH_LENGTH)]);
  const bands = [-3, 2, 7, 12, 17, 22].map((z) => toPoints([g(-40, z), g(40, z), g(40, z + 2.5), g(-40, z + 2.5)]));
  const crease = (z: number) => ({ a: g(-1.5, z), b: g(1.5, z) });
  const c = [crease(0), crease(POPPING_CREASE_OFFSET), crease(PITCH_LENGTH - POPPING_CREASE_OFFSET)];
  const s = [-STUMP_HALF_WIDTH, 0, STUMP_HALF_WIDTH].map((x) => ({ b: g(x, PITCH_LENGTH), t: P(x, STUMP_HEIGHT, PITCH_LENGTH) }));
  const bn = track.bounce ? g(track.bounce.x, track.bounce.z) : null;
  const rel = P(track.release.x, track.release.h, track.release.z);
  const last = (track.impact ?? track.end) ? P((track.impact ?? track.end)!.x, (track.impact ?? track.end)!.h, (track.impact ?? track.end)!.z) : null;
  const projected = track.projected ? toPath([P(track.impact!.x, track.impact!.h, track.impact!.z), P(track.projected.x, track.projected.h, track.projected.z)]) : '';
  const verdict = call.review?.wicket.verdict;
  const verdictColour = verdict === 'out' ? '#D0112B' : verdict === 'umpires-call' ? '#F0E2BE' : '#C6FF1A';
  const ins = call.review ? { x: 44 + (call.review.wicket.x / STUMP_HALF_WIDTH) * 9, y: 98 - (call.review.wicket.z / STUMP_HEIGHT) * 72 } : null;
  const alt = track.mode === 'bowled' ? 'DRS view: the ball path into the stumps' : track.mode === 'wide' ? 'DRS view: the ball passing outside the wide guideline' : 'DRS review: pitching, impact and the projected path';
  return (
    <svg role="img" aria-label={alt} viewBox="0 0 340 300" style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 16 }}>
      <defs>
        <linearGradient id={`${uid}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2A5A1F" /><stop offset="1" stopColor="#4A8833" /></linearGradient>
        <linearGradient id={`${uid}p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B9A873" /><stop offset="1" stopColor="#D8C99A" /></linearGradient>
        <radialGradient id={`${uid}b`} cx="35%" cy="35%" r="70%"><stop offset="0" stopColor="#ff7a8e" /><stop offset="1" stopColor="#9E0F22" /></radialGradient>
      </defs>
      <filter id={`${uid}glow`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.5" /></filter>
      <rect width="340" height="300" fill={`url(#${uid}g)`} />
      {bands.map((b, i) => <polygon key={i} points={b} fill="#fff" opacity="0.05" />)}
      <polygon points={pitch} fill={`url(#${uid}p)`} />
      <g stroke="#fff" strokeWidth="1.4">{c.map((l, i) => <line key={i} x1={l.a[0]} y1={l.a[1]} x2={l.b[0]} y2={l.b[1]} />)}</g>
      {track.mode === 'wide' && (
        <g>
          <polygon points={toPoints([g(wideOffM, 0), g(3, 0), g(3, PITCH_LENGTH), g(wideOffM, PITCH_LENGTH)])} fill="#F8509A" opacity="0.16" />
          <polygon points={toPoints([g(-wideLegM, 0), g(-3, 0), g(-3, PITCH_LENGTH), g(-wideLegM, PITCH_LENGTH)])} fill="#F8509A" opacity="0.16" />
          {[wideOffM, -wideLegM].map((x) => <line key={x} x1={g(x, 0)[0]} y1={g(x, 0)[1]} x2={g(x, PITCH_LENGTH)[0]} y2={g(x, PITCH_LENGTH)[1]} stroke="#F8509A" strokeWidth="1.6" strokeDasharray="5 4" />)}
        </g>
      )}
      {track.mode === 'lbw' && <polygon points={toPoints([g(-STUMP_HALF_WIDTH, PITCH_LENGTH), g(STUMP_HALF_WIDTH, PITCH_LENGTH), P(STUMP_HALF_WIDTH, STUMP_HEIGHT, PITCH_LENGTH), P(-STUMP_HALF_WIDTH, STUMP_HEIGHT, PITCH_LENGTH)])} fill="#C6FF1A" opacity="0.18" />}
      <g stroke="#F4E3B0" strokeWidth="5.2" strokeLinecap="round">{s.map((q, i) => <line key={i} x1={q.b[0]} y1={q.b[1]} x2={q.t[0]} y2={q.t[1]} />)}</g>
      <line x1={s[0].t[0]} y1={s[0].t[1]} x2={s[2].t[0]} y2={s[2].t[1]} stroke="#fff" strokeWidth="3" />
      {[line(pre), line(post)].map((d, i) => (<g key={i}><path d={d} fill="none" stroke="#0A1024" strokeOpacity="0.55" strokeWidth="8" strokeLinecap="round" /><path d={d} fill="none" stroke="#F8509A" strokeWidth="4.6" strokeLinecap="round" /></g>))}
      {bn && <g><circle cx={bn[0]} cy={bn[1]} r="10" fill="none" stroke="#C6FF1A" strokeWidth="3" /><circle cx={bn[0]} cy={bn[1]} r="3.4" fill="#C6FF1A" /><Tag x={bn[0] + 14} y={bn[1] + 4} text="Pitching" /></g>}
      {track.impact && last && <g><circle cx={last[0]} cy={last[1]} r="11" fill="none" stroke="#F0E2BE" strokeWidth="3.2" /><circle cx={last[0]} cy={last[1]} r="4" fill="#F0E2BE" /><Tag x={last[0] + 15} y={last[1] - 8} text="Impact" /></g>}
      {projected && (<g><path d={projected} fill="none" stroke="#C6FF1A" strokeWidth="11" strokeLinecap="round" opacity="0.55" filter={`url(#${uid}glow)`} /><path d={projected} fill="none" stroke="#C6FF1A" strokeWidth="6" strokeLinecap="round" strokeDasharray="10 7" /></g>)}
      <circle cx={rel[0]} cy={rel[1]} r="5.4" fill={`url(#${uid}b)`} stroke="#0A1024" strokeWidth="1" />
      {track.end && last && <circle cx={last[0]} cy={last[1]} r="6.5" fill={`url(#${uid}b)`} stroke="#fff" strokeWidth="1.4" />}
      {ins && (
        <g transform="translate(10 182)">
          <rect width="88" height="112" rx="12" fill="#0A1024" opacity="0.9" stroke="#fff" strokeOpacity="0.18" />
          <text x="44" y="17" fontSize="9.5" fontWeight="700" fill="#A4ACC6" textAnchor="middle" style={{ fontFamily: 'Inter, sans-serif', letterSpacing: '.06em' }}>STUMPS</text>
          <rect x="20" y="26" width="48" height="72" fill="#C6FF1A" opacity="0.1" />
          <g stroke="#F4E3B0" strokeWidth="3" strokeLinecap="round">{[26, 44, 62].map((x) => <line key={x} x1={x} y1="26" x2={x} y2="98" />)}</g>
          <rect x="19" y="25" width="50" height="74" fill="none" stroke="#F0E2BE" strokeWidth="1.3" strokeDasharray="4 3" />
          <circle cx={Math.max(22, Math.min(66, ins.x))} cy={Math.max(28, Math.min(96, ins.y))} r="6" fill={verdictColour} stroke="#0A1024" strokeWidth="1.4" />
        </g>
      )}
    </svg>
  );
}

function Tag({ x, y, text }: { x: number; y: number; text: string }) {
  return <text x={x} y={y} fontSize="12" fontWeight="800" fill="#fff" stroke="#0A1024" strokeWidth="3.2" paintOrder="stroke" style={{ fontFamily: 'Inter, sans-serif' }}>{text}</text>;
}
