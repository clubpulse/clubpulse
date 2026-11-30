// The four pillars. Community is off until moderation exists, and is shown that way in every view.
// With a value the tile shows a score out of 100; without one it shows only whether the pillar is on.

import { PILLARS } from '@/lib/nav/pillars';
import { Chip } from './ui';

const COMMUNITY_OFF = 'Off until moderation exists';

export function PillarStrip({ values }: { values?: Partial<Record<'technique' | 'wellness' | 'academy', number | null>> }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="The four pillars">
      {PILLARS.map((p) => {
        const off = p.key === 'community';
        const v = off ? undefined : values?.[p.key as 'technique' | 'wellness' | 'academy'];
        return (
          <div key={p.key} className={`rounded-2xl border p-3.5 ${off ? 'border-dashed border-white/15 bg-white/[0.02] opacity-80' : 'border-white/10 bg-surface-2'}`}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-white">{p.title}</p>
              {off ? <Chip tone="muted">Off</Chip> : <Chip tone="green">On</Chip>}
            </div>
            {off ? (
              <p className="mt-2 text-xs text-white/55">{COMMUNITY_OFF}</p>
            ) : v !== undefined ? (
              <p className="mt-2 text-2xl font-extrabold leading-none text-brand-sky">{v === null ? 'No score' : v}<span className="ml-1 text-xs font-medium text-white/40">{v === null ? '' : '/ 100'}</span></p>
            ) : (
              <p className="mt-2 text-xs text-white/55">{p.short}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
