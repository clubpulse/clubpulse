// The no-ball evidence: the front boot landing against the popping crease, with the margin and the frame it was read from.
// The frame number and fps come from the read, never a fixed label.
import { useId } from 'react';
import { footLabel } from '@/lib/net-lab/contest/view';

export function FootFrame({ marginM, frame, fps }: { marginM: number | null; frame: number | null; fps?: number | null }) {
  const uid = useId().replace(/:/g, '');
  const over = marginM != null && marginM < 0;
  const note = footLabel(marginM);
  const cap = [frame != null ? `Frame ${frame}` : null, fps ? `${Math.round(fps)} fps` : null].filter(Boolean).join(' · ');
  return (
    <svg role="img" aria-label={note ? `Front foot landing, ${note}` : 'Front foot landing'} viewBox="0 0 340 340" style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 16 }}>
      <defs>
        <linearGradient id={`${uid}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4C8A34" /><stop offset="1" stopColor="#2B5C20" /></linearGradient>
        <filter id={`${uid}b`}><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      <rect width="340" height="340" fill={`url(#${uid}g)`} />
      <rect y="150" width="340" height="190" fill="#D3C493" />
      <rect y="146" width="340" height="8" fill="#000" opacity="0.2" filter={`url(#${uid}b)`} />
      <rect y="206" width="340" height="9" fill="#F7F5EC" /><rect y="206" width="340" height="9" fill="none" stroke="#C6FF1A" strokeWidth="2" />
      <ellipse cx={over ? 190 : 190} cy={over ? 262 : 300} rx="62" ry="14" fill="#000" opacity="0.28" filter={`url(#${uid}b)`} />
      <g transform={`translate(0 ${over ? 0 : 56}) rotate(-8 190 190)`}>
        <path d="M150 120 C150 98 232 98 232 126 L236 250 C236 290 150 292 148 250 Z" fill="#EDE8D8" stroke="#0A1024" strokeWidth="2" />
        <path d="M148 244 C150 292 236 290 236 244 L236 258 C236 300 150 302 148 258 Z" fill="#14172B" />
        <path d="M164 130 L218 130 M166 150 L216 150 M168 170 L214 170" stroke="#0A1024" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
        <path d="M158 206 C170 196 214 196 226 206" fill="none" stroke="#D0112B" strokeWidth="3" />
      </g>
      {note && <g><line x1="270" x2="270" y1="186" y2="206" stroke="#F8509A" strokeWidth="3" /><path d="M264 186h12M264 206h12" stroke="#F8509A" strokeWidth="3" /><text x="282" y="201" fontSize="14" fontWeight="700" fill="#fff" stroke="#0A1024" strokeWidth="3" paintOrder="stroke" style={{ fontFamily: 'Inter, sans-serif' }}>{note}</text></g>}
      <text x="14" y="228" fontSize="12" fontWeight="700" fill="#0A1024" style={{ fontFamily: 'Inter, sans-serif', letterSpacing: '.05em' }}>POPPING CREASE</text>
      {cap && <g><rect x="12" y="12" width={20 + cap.length * 7.4} height="28" rx="14" fill="#0A1024" opacity="0.8" /><text x="26" y="31" fontSize="13" fontWeight="600" fill="#fff" style={{ fontFamily: 'Inter, sans-serif' }}>{cap}</text></g>}
    </svg>
  );
}
