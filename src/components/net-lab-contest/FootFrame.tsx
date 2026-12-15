'use client';

// The no-ball evidence: a rendered close-up of the front boot and the popping crease, with the crease line and the margin drawn on it,
// and the frame it was read from. The frame number and fps come from the read, never a fixed label. `frameSrc` is the private frame from
// the clip, shown only in this browser and never uploaded or stored.
import { footLabel } from '@/lib/net-lab/contest/view';
import { Scene3D } from './Scene3D';

export function FootFrame({ marginM, frame, fps, frameSrc }: { marginM: number | null; frame: number | null; fps?: number | null; frameSrc?: string | null }) {
  const note = footLabel(marginM);
  const cap = [frame != null ? `Frame ${frame}` : null, fps ? `${Math.round(fps)} fps` : null].filter(Boolean).join(' · ');
  return (
    <div className="relative">
      <Scene3D mode="crease" label={note ? `Front foot landing, ${note}` : 'Front foot landing'} marginM={marginM} frameSrc={frameSrc} />
      {cap && <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#0A1024]/85 px-3 py-1 text-[13px] font-semibold text-white ring-1 ring-white/15">{cap}</span>}
      {note && <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-[#0A1024]/85 px-3 py-1.5 text-sm font-extrabold text-white ring-1 ring-white/15">{note}</span>}
    </div>
  );
}
