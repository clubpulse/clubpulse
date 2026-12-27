'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { V6Nav } from '@/components/v6/V6Nav';
import { V6Footer } from '@/components/v6/V6Footer';
import { initMotion } from '@/components/v6/motion';
import '@/components/v6/v6.css';
import './pillars.css';

export type PillarKey = 'analysis' | 'academy' | 'wellness' | 'community';

/**
 * Shared frame for the four pillar pages: the same navigation, footer and motion engine as the homepage and role pages,
 * with one `main` landmark. Each pillar supplies its own composition as children.
 */
export function PillarShell({ pillar, accent, children }: { pillar: PillarKey; accent: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current?.querySelector<HTMLElement>('[data-su-root]');
    if (!root) return;
    const m = initMotion(root);
    return () => m.destroy();
  }, [pillar]);
  return (
    <div ref={ref} className={`v6 pl pl-${pillar}`} style={{ '--accent': accent } as CSSProperties}>
      <div data-su-root="">
        <V6Nav current={pillar} />
        <div id="scroll-container">
          <main id="main">{children}</main>
          <V6Footer />
        </div>
      </div>
    </div>
  );
}
