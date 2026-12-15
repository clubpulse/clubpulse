// The data drawn over the pre-rendered still on devices that do not run the live scene. Positions come from the same pinhole camera the
// live scene uses (scene/camera.ts), so a fielder, a ball path or a marker sits on the still exactly where the live scene would put it.
import type { Field, BallCall } from '@/lib/net-lab/contest/types';
import { groundCamFor, project as projectPx, topCamFor, type Cam } from '@/lib/net-lab/contest/scene/camera';
import { toWorld, type V3 } from '@/lib/net-lab/contest/scene/frame';
import { creaseStillCam, drsStillCam, trackPath, type Pt } from '@/lib/net-lab/contest/scene/sequence';
import { POPPING_CREASE_Y_BOWLER } from '@/lib/net-lab/contest/constants';
import { drsTrack } from '@/lib/net-lab/contest/view';
import type { SceneMode, ShotLine } from './runtime';

/** The stills are rendered for a 65 m boundary; other boundaries are scaled onto them. */
export const STILL_R = 65;
export const stillScale = (boundary: number) => STILL_R / boundary;
export const stillCamFor = (mode: SceneMode, aspect: number, _boundary?: number, topDown?: boolean): Cam =>
  mode === 'drs' ? drsStillCam(aspect) : mode === 'crease' ? creaseStillCam(aspect) : mode === 'ground' ? groundCamFor(STILL_R, 36, aspect) : topDown ? topCamFor(STILL_R, aspect) : groundCamFor(STILL_R, 46, aspect);
// (the boundary argument is kept so callers read the same everywhere; the still is always the 65 m ground)
export const peopleScaleFor = (mode: SceneMode) => (mode === 'ground' || mode === 'setter' ? Math.max(1, STILL_R / 19) : 1);

const PINK = '#F8509A', LIME = '#C6FF1A', CHERRY = '#D0112B', CREAM = '#F0E2BE';
const colourFor = (s: { runs: number; outcome: string }) => (['bowled', 'caught', 'lbw'].includes(s.outcome) ? CHERRY : s.runs >= 4 ? PINK : s.runs > 0 ? LIME : CREAM);

export function StillOverlay({ mode, aspect, boundary, field, shots, call, marginM, topDown, highlightId, labels, hand }: {
  hand?: 'RHB' | 'LHB';
  mode: SceneMode; aspect: number; boundary: number; field?: Field | null; shots?: ShotLine[]; call?: Pick<BallCall, 'outcome' | 'review' | 'evidence'> | null;
  marginM?: number | null; topDown?: boolean; highlightId?: string; labels?: boolean;
}) {
  const W = 1000, H = 1000 / aspect, cam = stillCamFor(mode, aspect, boundary, topDown);
  // a left-hander is the picture mirrored: every point is flipped across the middle, the text is not
  const project = (c: Cam, p: V3) => { const s = projectPx(c, p); return s && hand === 'LHB' ? { ...s, x: 1 - s.x } : s; };
  const k = stillScale(boundary);
  const P = (p: Pt) => project(cam, toWorld(p.x * k, p.y * k, p.z));
  const pts = (a: Pt[]) => a.map((p) => P(p)).filter((p): p is NonNullable<ReturnType<typeof P>> => !!p).map((p) => `${(p.x * W).toFixed(1)},${(p.y * H).toFixed(1)}`).join(' ');
  const th = Math.tan((cam.fov * Math.PI) / 360), ps = peopleScaleFor(mode);
  const people = [...(field?.fielders ?? [])].map((f) => ({ f, s: project(cam, toWorld(f.x * k, f.y * k, 0)) })).filter((q) => q.s).sort((a, b) => b.s!.depth - a.s!.depth);
  const batter = field && mode !== 'drs' ? project(cam, toWorld(0.4, -10.06 + 1.1, 0)) : null;
  const person = (s: { x: number; y: number; depth: number }, key: string, kit: string, ring?: boolean) => {
    const px = ((1.8 * ps) / (s.depth * 2 * th)) * H, x = s.x * W, y = s.y * H, wd = px * 0.28;
    return (
      <g key={key}>
        <ellipse cx={x + px * 0.12} cy={y} rx={px * 0.3} ry={px * 0.07} fill="#000" opacity="0.3" />
        <rect x={x - wd / 2} y={y - px * 0.78} width={wd} height={px * 0.6} rx={wd / 2.4} fill={kit} />
        <rect x={x - wd * 0.42} y={y - px * 0.2} width={wd * 0.84} height={px * 0.2} rx={wd / 4} fill="#EFECE0" />
        <circle cx={x} cy={y - px * 0.88} r={px * 0.085} fill="#B98B66" />
        {ring && <ellipse cx={x} cy={y} rx={px * 0.34} ry={px * 0.1} fill="none" stroke={CHERRY} strokeWidth="2" />}
      </g>
    );
  };
  const dot = (p: Pt, r: number, c: string, k: string) => { const s = P(p); return s ? <g key={k}><circle cx={s.x * W} cy={s.y * H} r={r + 3} fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="2" /><circle cx={s.x * W} cy={s.y * H} r={r} fill={c} /></g> : null; };

  const track = mode === 'drs' && call ? drsTrack(call) : null;
  const path = track ? trackPath(track) : null;
  const creaseA = project(cam, toWorld(-0.6, POPPING_CREASE_Y_BOWLER, 0.003)), creaseB = project(cam, toWorld(0.6, POPPING_CREASE_Y_BOWLER, 0.003));
  const toe = marginM != null ? project(cam, toWorld(0.3, POPPING_CREASE_Y_BOWLER + marginM + 0.02, 0.003)) : null;

  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
      {people.map(({ f, s }) => person(s!, f.id, f.role === 'keeper' ? '#2B6D8C' : '#F2EFE4', f.id === highlightId))}
      {batter && person(batter, 'bat', '#F2EFE4')}
      {(shots ?? []).map((s, i) => {
        const g = s.points.map((p) => ({ ...p, z: 0 })), c = colourFor(s), e = s.points[s.points.length - 1];
        return (
          <g key={i}>
            <polyline points={pts(g)} fill="none" stroke="#000" strokeOpacity="0.3" strokeWidth="5" strokeLinecap="round" />
            <polyline points={pts(s.points)} fill="none" stroke={c} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            {e && dot(e, 8, c, 'e')}
          </g>
        );
      })}
      {path && (
        <g>
          <polyline points={pts(path.pre)} fill="none" stroke={PINK} strokeWidth="6" strokeLinecap="round" />
          <polyline points={pts(path.post)} fill="none" stroke={PINK} strokeWidth="6" strokeLinecap="round" />
          {path.projected.length > 0 && <polyline points={pts(path.projected)} fill="none" stroke={LIME} strokeOpacity="0.6" strokeWidth="9" strokeLinecap="round" />}
          {path.pre.length > 0 && dot(path.pre[path.pre.length - 1], 7, LIME, 'p')}
          {path.post.length > 0 && dot(path.post[path.post.length - 1], 7, CREAM, 'i')}
        </g>
      )}
      {mode === 'crease' && creaseA && creaseB && <line x1={creaseA.x * W} y1={creaseA.y * H} x2={creaseB.x * W} y2={creaseB.y * H} stroke={LIME} strokeWidth="5" />}
      {mode === 'crease' && toe && <circle cx={toe.x * W} cy={toe.y * H} r="10" fill={(marginM ?? 0) < 0 ? PINK : LIME} stroke="#fff" strokeWidth="3" />}
      {labels && people.filter(({ f }) => f.role === 'fielder' && f.label).map(({ f, s }) => (
        <text key={`l${f.id}`} x={s!.x * W} y={s!.y * H + 22} textAnchor="middle" fontSize="19" fontWeight="700" fill="#fff" stroke="#0A1024" strokeWidth="4" paintOrder="stroke">{f.label}</text>
      ))}
    </svg>
  );
}
