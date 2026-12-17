'use client';

import { Gauge, Smartphone, Sun, type LucideIcon } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { filmTips, platformFromUserAgent, type FilmTipId, type Platform } from '@/lib/analysis/film-guide';

// Animated line icons from the V6 set: gl / gl-* are the shared motion classes (globals.css), which stop
// for visitors who ask for reduced motion.
const ICONS: Record<FilmTipId, { Icon: LucideIcon; motion: string }> = {
  speed: { Icon: Gauge, motion: 'gl-wiggle' },
  light: { Icon: Sun, motion: 'gl-spin' },
  view: { Icon: Smartphone, motion: 'gl-float' },
};

export function FilmTipList({ compact = false }: { compact?: boolean }) {
  // The server and the first paint show the generic set; the phone's own set follows once the browser is known
  const platform = useSyncExternalStore<Platform>(() => () => {}, () => platformFromUserAgent(navigator.userAgent), () => 'other');
  return (
    <ul className={compact ? 'mx-auto mt-3 max-w-sm space-y-2 text-left' : 'space-y-3'}>
      {filmTips(platform).map((tip) => {
        const { Icon, motion } = ICONS[tip.id];
        return (
          <li key={tip.id} className="flex items-start gap-3">
            <span className={`gl ${motion} mt-0.5 inline-flex shrink-0`} aria-hidden>
              <Icon size={20} color="#C6FF1A" strokeWidth={2} />
            </span>
            <span className="text-sm leading-relaxed text-neutral-200">
              {tip.label && <span className="mb-0.5 block text-xs font-semibold uppercase tracking-wide text-[#C6FF1A]">{tip.label}</span>}
              {tip.label ? <span className="font-medium text-white">{tip.text}</span> : tip.text}
              {tip.hints.map((hint) => <span key={hint} className="mt-0.5 block text-xs text-neutral-400">{hint}</span>)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
