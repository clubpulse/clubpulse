'use client';

import { useEffect, useState, type ComponentType, type MutableRefObject } from 'react';
import type { ReplayData } from '@/lib/replay/clip';

type GroundProps = { data: ReplayData; positionRef: MutableRefObject<number>; visible: boolean };

/** The same size as the finished viewer (picture plus its controls), so nothing moves when three.js arrives. */
export function ViewerSkeleton() {
  return (
    <div aria-label="Loading the 3D replay" role="status" style={{ width: '100%' }}>
      <div style={{ width: '100%', minHeight: 320, aspectRatio: '1 / 0.62', borderRadius: 10, background: 'linear-gradient(180deg, #101211 0%, #101211 62%, #10251E 62%, #10251E 100%)', opacity: 0.9 }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
        <div style={{ minHeight: 44, width: 84, borderRadius: 999, background: 'rgba(240,226,190,.10)' }} />
        <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'rgba(240,226,190,.10)' }} />
      </div>
      <div style={{ height: 13, marginTop: 8 }} />
    </div>
  );
}

function ReplayUnavailable() {
  return (
    <div role="status" data-replay-unavailable="load" style={{ width: '100%', minHeight: 200, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8, padding: '24px 20px', borderRadius: 10, background: '#101211', color: '#F5F4EF' }}>
      <strong style={{ fontSize: 16 }}>3D replay unavailable on this device</strong>
      <span style={{ fontSize: 14, lineHeight: 1.5, color: 'rgba(245,244,239,0.75)' }}>
        The 3D view could not be loaded. Your analysis and the 2D view are not affected. Reload the page, or try another browser.
      </span>
    </div>
  );
}

// three.js is large and needs the browser, so it loads once, only there, and only when the 3D view is first wanted.
export const preloadGround = () => { void import('./CricketGround3D'); };

export function ReplayViewer({ data, positionRef, visible }: GroundProps) {
  const [Ground, setGround] = useState<ComponentType<GroundProps> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(() => { if (alive) setFailed(true); }, 12000);
    void import('./CricketGround3D').then((mod) => {
      if (!alive) return;
      window.clearTimeout(timer);
      setFailed(false);
      setGround(() => mod.CricketGround3D);
    }).catch(() => {
      if (!alive) return;
      window.clearTimeout(timer);
      setFailed(true);
    });
    return () => { alive = false; window.clearTimeout(timer); };
  }, []);

  if (Ground) return <Ground data={data} positionRef={positionRef} visible={visible} />;
  if (failed) return <ReplayUnavailable />;
  return <ViewerSkeleton />;
}
