'use client';

// The small "Last session" picture on the One Fix card: a real frame from the player's own latest session video,
// or a clean Ink tile with a vector icon when there is none (or it will not load). It links to the clips page.

import { useState } from 'react';
import Link from 'next/link';
import { AppIcon } from '@/components/app/AppIcon';

export type FootageState = 'ready' | 'pending' | 'unavailable' | 'none';

const EMPTY_LABEL: Record<FootageState, string> = {
  ready: 'Footage unavailable',
  pending: 'Analysis in progress',
  unavailable: 'Footage unavailable',
  none: 'No clips yet',
};

/** `state` says why there is no video: nothing filmed yet, analysis still running, or an analysis whose video cannot be opened.
 *  A video that fails to load is always reported as unavailable. `poster` is an optional still shown instead of the icon. */
export function LastSessionThumb({ src, state = 'none', poster }: { src: string | null; state?: FootageState; poster?: string | null }) {
  const [failed, setFailed] = useState(false);
  const show = !!src && !failed;
  return (
    <Link href="/analyse" aria-label="Last session" data-last-session={show ? 'video' : 'fallback'} className="one-fix-thumb v8-thumb">
      <span className="v8-thumb-stage">
        {show ? (
          <video
            src={`${src}#t=0.5`}
            muted
            playsInline
            preload="metadata"
            aria-hidden
            tabIndex={-1}
            onError={() => setFailed(true)}
            onLoadedMetadata={(e) => { try { e.currentTarget.currentTime = 0.5; } catch { /* the first frame will do */ } }}
          />
        ) : (
          <span className="v8-thumb-empty" data-state={failed ? 'unavailable' : state}>
            {poster ? <img src={poster} alt="" className="v8-thumb-poster" /> : <AppIcon name="clip" size={28} stroke={1.9} draw={false} />}
            <span>{failed ? EMPTY_LABEL.unavailable : EMPTY_LABEL[state]}</span>
          </span>
        )}
      </span>
      <span className="v8-thumb-cap">{show ? 'Last session' : state === 'none' ? 'Last session' : 'Latest analysis'}</span>
    </Link>
  );
}
