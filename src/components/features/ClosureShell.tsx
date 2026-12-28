'use client';
// Light wrapper for the small closure pages (get started, join, upload consent): the same navigation, footer and tokens as the
// redesigned public pages, with one quiet entrance. No page logic lives here.
import type { ReactNode } from 'react';
import { FeatureShell, type FxMotion } from './FeatureShell';

const motion: FxMotion = ({ gsap }) => {
  gsap.from('.cl-in > *', { y: 22, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out', delay: 0.1 });
};

export function ClosureShell({ current = '', children }: { current?: string; children: ReactNode }) {
  return <FeatureShell current={current} tone="closure" motion={motion}>{children}</FeatureShell>;
}
