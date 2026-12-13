'use client';

import dynamic from 'next/dynamic';
import type { P3 } from '@/lib/replay/ground';

// three.js needs the browser, so it loads only there.
const Ground = dynamic(() => import('./CricketGround3D').then((m) => m.CricketGround3D), {
  ssr: false,
  loading: () => <div style={{ minHeight: 320, borderRadius: 18, background: 'linear-gradient(#3b82c4, #9cd0f0 70%, #4aa043 70%)' }} aria-label="Loading the ground" />,
});

export function ReplayViewer({ keypoints }: { keypoints: P3[][] }) {
  return <Ground keypoints={keypoints} />;
}
