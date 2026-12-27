'use client';

// The small "Last session" picture on the One Fix card: a real frame from the player's own latest session video,
// or a clean Ink tile with a vector icon when there is none (or it will not load). It links to the clips page.

import { useState } from 'react';
import Link from 'next/link';
import { AppIcon } from '@/components/app/AppIcon';

export function LastSessionThumb({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  const show = !!src && !failed;
  return (
    <Link href="/analyse" aria-label="Last session" data-last-session={show ? 'video' : 'fallback'} className="one-fix-thumb" style={{ position: 'relative', flexShrink: 0, width: 86, height: 112, borderRadius: 14, overflow: 'hidden', background: '#0A1024', display: 'block', textDecoration: 'none' }}>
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
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 38%', pointerEvents: 'none' }}
        />
      ) : (
        <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: '#C6FF1A', paddingBottom: 18 }}>
          <AppIcon name="clip" size={28} stroke={1.9} draw={false} />
        </span>
      )}
      <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '16px 6px 6px', background: 'linear-gradient(to top, rgba(10,16,36,.92), rgba(10,16,36,0))', color: '#fff', fontSize: 11, fontWeight: 700, textAlign: 'center' }}>Last session</span>
    </Link>
  );
}
