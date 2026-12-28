'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { V6Nav } from '@/components/v6/V6Nav';
import { V6Footer } from '@/components/v6/V6Footer';
import { initMotion } from '@/components/v6/motion';
import '@/components/v6/v6.css';
import '@/components/pillars/pillars.css';
import './public.css';

/**
 * Shared frame for the Phase 3 public pages: the approved navigation, footer and motion engine, one `main` landmark
 * and a skip target. Each page supplies its own composition. `current` highlights the matching navigation link.
 */
export function PublicShell({ page, current, accent, children }: { page: string; current: string; accent: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current?.querySelector<HTMLElement>('[data-su-root]');
    if (!root) return;
    const m = initMotion(root);
    return () => m.destroy();
  }, [page]);
  return (
    <div ref={ref} className={`v6 pl pu pu-${page}`} style={{ '--accent': accent } as CSSProperties}>
      <div data-su-root="">
        <V6Nav current={current} />
        <div id="scroll-container">
          <main id="main">{children}</main>
          <V6Footer />
        </div>
      </div>
    </div>
  );
}
