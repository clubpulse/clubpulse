'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { HERO_REPLAY_EVENT } from '@/lib/marketing/routes';

/**
 * The signature entrance every marketing page opens with: the eyebrow, then the headline, zoom in.
 * It plays on load, again when the SHIFTUP logo is clicked on this page, and is skipped for people who
 * prefer reduced motion (the CSS switches the animation off).
 */
export function HeroIntro({ eyebrow, children, sub, accent = '#fff' }: { eyebrow: string; children: ReactNode; sub?: ReactNode; accent?: string }) {
  const pathname = usePathname();
  const [run, setRun] = useState(0);
  useEffect(() => {
    const again = () => setRun((n) => n + 1);
    window.addEventListener(HERO_REPLAY_EVENT, again);
    return () => window.removeEventListener(HERO_REPLAY_EVENT, again);
  }, []);
  return (
    <div key={`${pathname}:${run}`} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <span className="su-eyebrow su-zoom su-keep" style={{ alignSelf: 'flex-start', color: accent }}>{eyebrow}</span>
      <h1 className="su-h1 su-zoom d1 su-keep">{children}</h1>
      {sub ? <div className="su-zoom d2">{sub}</div> : null}
    </div>
  );
}
