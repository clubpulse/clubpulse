'use client';

// Camera setup: the phone behind the bowler's stumps. With a camera we show the live picture; without one, the drawn net view.
// The three framing checks (batter, pitch, jump and landing) are ticked by the person, since the tracker cannot confirm them yet.
// The fps tick comes from what the camera really reports, so a 30 fps phone never shows a green "60 fps".
import { useEffect, useRef, useState } from 'react';
import { NetView } from './NetView';
import { primary } from './NetLabShell';

export const MIN_FPS = 60;

export function CameraSetup({ onStart, onFps }: { onStart: () => void; onFps?: (fps: number | null) => void }) {
  const video = useRef<HTMLVideoElement | null>(null);
  const [live, setLive] = useState(false);
  const [fps, setFps] = useState<number | null>(null);
  const [ok, setOk] = useState({ batter: false, pitch: false, jump: false });

  useEffect(() => {
    let stream: MediaStream | null = null, dead = false;
    if (!navigator.mediaDevices?.getUserMedia) return;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', frameRate: { ideal: 120 } }, audio: false }).then((s) => {
      if (dead) { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s;
      if (video.current) video.current.srcObject = s;
      const f = s.getVideoTracks()[0]?.getSettings().frameRate ?? null;
      setFps(f); onFps?.(f); setLive(true);
    }).catch(() => undefined);
    return () => { dead = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, [onFps]);

  const fpsOk = fps != null && fps >= MIN_FPS;
  const checks: Array<[keyof typeof ok | 'fps', string, boolean]> = [['batter', 'Batter in frame', ok.batter], ['pitch', 'Pitch in frame', ok.pitch], ['jump', 'Jump and landing', ok.jump], ['fps', fps ? `${Math.round(fps)} fps ${fpsOk ? 'on' : 'is low, aim for 60'}` : '60 fps on', fpsOk]];
  return (
    <div className="space-y-4 lg:grid lg:grid-cols-[1.4fr_1fr] lg:gap-6 lg:space-y-0">
      <div className="relative aspect-[390/560] overflow-hidden rounded-3xl bg-[#0F1730] ring-1 ring-white/10 lg:aspect-[4/3]">
        {live ? <video ref={video} autoPlay playsInline muted className="h-full w-full object-cover" aria-label="Camera preview" /> : <NetView guide ok={ok} height={560} />}
        {live && <div className="pointer-events-none absolute inset-0"><NetView guide ok={ok} height={560} /></div>}
      </div>
      <div className="space-y-3">
        <p className="text-sm text-[#E7EBF8]">Put the phone behind the bowler&apos;s stumps. Tap each check when it is in the dashed outline.</p>
        <ul className="space-y-2">
          {checks.map(([k, text, on]) => (
            <li key={k}>
              {k === 'fps' ? <div className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-[#0F1730] px-4 ring-1 ring-white/10"><Tick on={on} />{text}</div>
                : <button type="button" aria-pressed={on} onClick={() => setOk((o) => ({ ...o, [k]: !o[k] }))} className="flex min-h-[48px] w-full items-center gap-3 rounded-2xl bg-[#0F1730] px-4 text-left ring-1 ring-white/10"><Tick on={on} />{text}</button>}
            </li>
          ))}
        </ul>
        <button type="button" onClick={onStart} className={primary}>Start session</button>
      </div>
    </div>
  );
}
const Tick = ({ on }: { on: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="10" fill={on ? '#C6FF1A' : 'none'} stroke={on ? '#C6FF1A' : '#8A93B2'} strokeWidth="1.6" />{on && <path d="M7 12.4l3.2 3.2L17 8.8" fill="none" stroke="#0A1024" strokeWidth="2" strokeLinecap="round" />}</svg>
);
