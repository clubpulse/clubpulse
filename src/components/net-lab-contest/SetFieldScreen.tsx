'use client';

// Set the field (bowler) and the read-only view of it (batter). The bowler drags realistic top-down players; on desktop the batter's
// tilted view sits beside it so you see what they will see. "Lock field" fixes it for the contest.
import { BOUNDARY_RADIUS } from '@/lib/net-lab/contest/constants';
import type { FieldPreset } from '@/lib/net-lab/contest/presets';
import type { Field } from '@/lib/net-lab/contest/types';
import { FieldSetter } from './FieldSetter';
import { Ground3D } from './Ground3D';
import { card, eyebrow, primary } from './NetLabShell';

export function SetFieldScreen({ field, onChange, boundary = BOUNDARY_RADIUS, preset, onPreset, onLock, error, lockLabel = 'Lock field' }: {
  field: Field; onChange: (f: Field) => void; boundary?: number; preset: FieldPreset | null; onPreset: (p: FieldPreset) => void; onLock: () => void; error?: string | null; lockLabel?: string;
}) {
  return (
    <div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
      <div className={card}><FieldSetter field={field} onChange={onChange} boundary={boundary} preset={preset} onPreset={onPreset} /></div>
      <div className="space-y-4">
        <section className={`${card} hidden lg:block`} aria-label="What the batter sees">
          <p className={eyebrow}>What the batter sees</p>
          <div className="mt-2"><Ground3D label="The field as the batter sees it" field={field} boundary={boundary} labels /></div>
        </section>
        {error && <p role="alert" className="text-sm text-[#F8509A]">{error}</p>}
        <button type="button" onClick={onLock} className={primary}>{lockLabel}</button>
      </div>
    </div>
  );
}

/** The batter's view: the locked field on the tilted ground, with the gaps noted. */
export function FieldReadonly({ field, boundary = BOUNDARY_RADIUS, bowlerName, gaps, onReady }: { field: Field; boundary?: number; bowlerName: string; gaps?: string | null; onReady: () => void }) {
  return (
    <div className="space-y-4 lg:mx-auto lg:max-w-2xl">
      <section className={card} aria-label="The field">
        <div className="mb-2 flex items-center justify-between"><p className="font-extrabold">{bowlerName}&apos;s field</p><span className="rounded-full bg-[#C6FF1A]/15 px-3 py-1 text-xs font-bold text-[#C6FF1A]">Locked</span></div>
        <Ground3D label={`${bowlerName}'s field`} field={field} boundary={boundary} labels />
        {gaps && <p className="mt-2 text-sm text-[#F0E2BE]">Gaps: {gaps}</p>}
      </section>
      <button type="button" onClick={onReady} className={primary}>Ready to bat</button>
    </div>
  );
}
