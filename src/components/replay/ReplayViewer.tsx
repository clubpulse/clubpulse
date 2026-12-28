'use client';

import dynamic from 'next/dynamic';
import type { MutableRefObject } from 'react';
import type { ReplayData } from '@/lib/replay/clip';

/** The same size as the finished viewer (picture plus its controls), so nothing moves when three.js arrives. */
export function ViewerSkeleton() {
  return (
    <div aria-label="Loading the 3D movement visualisation" role="status" style={{ width: '100%' }}>
      <div style={{ width: '100%', minHeight: 320, aspectRatio: '1 / 0.62', borderRadius: 18, background: 'linear-gradient(180deg, #1a2547 0%, #24325e 62%, #1c3a2a 62%, #1a3324 100%)', opacity: 0.9 }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
        <div style={{ minHeight: 44, width: 84, borderRadius: 999, background: 'rgba(240,226,190,.10)' }} />
        <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'rgba(240,226,190,.10)' }} />
      </div>
      <div style={{ height: 13, marginTop: 8 }} />
    </div>
  );
}

// three.js is large and needs the browser, so it loads once, only there, and only when the 3D view is first wanted.
const Ground = dynamic(() => import('./CricketGround3D').then((m) => m.CricketGround3D), { ssr: false, loading: () => <ViewerSkeleton /> });
export const preloadGround = () => { void import('./CricketGround3D'); };

export function ReplayViewer({ data, positionRef, visible }: { data: ReplayData; positionRef: MutableRefObject<number>; visible: boolean }) {
  return <Ground data={data} positionRef={positionRef} visible={visible} />;
}
