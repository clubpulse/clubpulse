'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Mounts the marketing motion (preloader, smooth scroll, text reveals, footer letters) for one marketing page.
 * It is only ever rendered by SiteChrome, so it never runs in the signed-in app, and gates.ts re-checks the route,
 * screen width, pointer type and reduced-motion setting before anything starts. The animation libraries are loaded
 * on demand and are not part of the signed-in app's bundles.
 */
export function MotionEngine() {
  const pathname = usePathname();
  useEffect(() => {
    let disposed = false;
    let stop: (() => void) | undefined;
    void import('./start')
      .then(({ startMotion }) => startMotion(pathname, () => disposed))
      .then((s) => { if (disposed) s(); else stop = s; })
      .catch(() => { /* motion is an enhancement: if it cannot start, the page is simply the static page */ });
    return () => { disposed = true; stop?.(); };
  }, [pathname]);
  return null;
}
