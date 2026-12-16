// The view from behind the bowler's stumps at dusk: the net, the pitch, the stumps. With `guide` it shows the dashed framing outlines
// for the batter, the pitch and the bowler's jump and landing, each with its tick (a tick only when `ok` says that part is in frame).
import { useId } from 'react';

export type FrameChecks = { batter: boolean; pitch: boolean; jump: boolean };

export function NetView({ guide = false, ok = { batter: true, pitch: true, jump: true }, height = 844 }: { guide?: boolean; ok?: FrameChecks; height?: number }) {
  const uid = useId().replace(/:/g, '');
  const vh = height, hz = Math.round(vh * 0.34), yS = hz + Math.round(vh * 0.07);
  const hw = (y: number) => 17 + 133 * ((y - yS) / (vh - yS));
  const cr = (f: number) => { const y = yS + (vh - yS) * f; return { y, a: 190 - hw(y) * 0.9, b: 190 + hw(y) * 0.9 }; };
  const c1 = cr(0.78), c2 = cr(0.05);
  const trees = `M0 ${hz} L0 ${hz - 26} Q 30 ${hz - 50} 60 ${hz - 24} Q 100 ${hz - 58} 140 ${hz - 22} Q 190 ${hz - 40} 240 ${hz - 20} Q 290 ${hz - 60} 330 ${hz - 24} Q 365 ${hz - 44} 390 ${hz - 22} L390 ${hz} Z`;
  const zb = { x: 125, y: yS - Math.round(vh * 0.1), w: 130, h: Math.round(vh * 0.17) };
  const zj = { x: 60, y: Math.round(vh * 0.66), w: 270, h: Math.round(vh * 0.27) };
  const tag = (x: number, y: number, w: number, text: string, on: boolean) => (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height="22" rx="11" fill="#0A1024" opacity="0.85" />
      <circle cx="12" cy="11" r="7" fill={on ? '#C6FF1A' : '#8A93B2'} />
      {on && <path d="M8.6 11l2.4 2.4 4.2-4.6" fill="none" stroke="#0A1024" strokeWidth="1.8" strokeLinecap="round" />}
      <text x="24" y="15" fontSize="11" fontWeight="700" fill="#fff" style={{ fontFamily: 'Inter, sans-serif' }}>{text}</text>
    </g>
  );
  const dash = (on: boolean) => ({ fill: 'none', stroke: on ? '#C6FF1A' : '#F0E2BE', strokeWidth: 2, strokeDasharray: '7 6' });
  return (
    <svg role="img" aria-label="The net from behind the bowler's stumps" viewBox={`0 0 390 ${vh}`} preserveAspectRatio="xMidYMid slice" style={{ display: 'block', width: '100%', height: '100%' }}>
      <defs>
        <linearGradient id={`${uid}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1B2547" /><stop offset=".7" stopColor="#5B6A96" /><stop offset="1" stopColor="#C9A98A" /></linearGradient>
        <linearGradient id={`${uid}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2B5A20" /><stop offset="1" stopColor="#4D8B36" /></linearGradient>
        <linearGradient id={`${uid}p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#BDAC79" /><stop offset="1" stopColor="#D8C99A" /></linearGradient>
      </defs>
      <rect width="390" height={hz} fill={`url(#${uid}s)`} /><path d={trees} fill="#10261A" />
      <rect y={hz} width="390" height={vh - hz} fill={`url(#${uid}g)`} />
      <polygon points={`40,${vh} 340,${vh} 207,${yS} 173,${yS}`} fill={`url(#${uid}p)`} />
      <line x1={c1.a} x2={c1.b} y1={c1.y} y2={c1.y} stroke="#fff" strokeWidth="2" /><line x1={c2.a} x2={c2.b} y1={c2.y} y2={c2.y} stroke="#fff" strokeWidth="1.2" />
      <g stroke="#F4E3B0" strokeWidth="2.4" strokeLinecap="round">{[190, 195, 200].map((x) => <line key={x} x1={x} x2={x} y1={yS - Math.round(vh * 0.04)} y2={yS} />)}</g>
      {guide && (
        <g>
          <rect x={zb.x} y={zb.y} width={zb.w} height={zb.h} rx="14" {...dash(ok.batter)} />
          <polygon points={`132,${zj.y - 14} 248,${zj.y - 14} 212,${zb.y + zb.h + 8} 168,${zb.y + zb.h + 8}`} {...dash(ok.pitch)} />
          <rect x={zj.x} y={zj.y} width={zj.w} height={zj.h} rx="14" {...dash(ok.jump)} />
          {tag(zb.x, zb.y - 28, 84, 'Batter', ok.batter)}{tag(258, Math.round(vh * 0.5), 70, 'Pitch', ok.pitch)}{tag(zj.x, zj.y + zj.h + 8, 132, 'Jump and landing', ok.jump)}
        </g>
      )}
    </svg>
  );
}
