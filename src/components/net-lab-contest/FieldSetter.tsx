'use client';

// The bowler sets the field once, on the 3D ground (tilted, with a top-down toggle): a preset, then drag anyone to move them. Nine fielders,
// the keeper and the bowler, with the 30-yard ring and the rope marked. The batter sees the same field.
// Keyboard: focus a fielder (Tab) and use the arrow keys to move one metre, Shift for five.

import { useCallback, useState } from 'react';
import { BOUNDARY_RADIUS } from '@/lib/net-lab/contest/constants';
import { FIELD_PRESETS, PRESET_LABEL, clampToGround, presetField, type FieldPreset } from '@/lib/net-lab/contest/presets';
import type { Field } from '@/lib/net-lab/contest/types';
import { Scene3D } from './Scene3D';

export function FieldSetter({ field, onChange, boundary = BOUNDARY_RADIUS, preset, onPreset }: {
  field: Field; onChange: (f: Field) => void; boundary?: number; preset?: FieldPreset | null; onPreset?: (p: FieldPreset) => void;
}) {
  const [top, setTop] = useState(false);
  const edge = boundary - 1.5;

  const move = useCallback((id: string, x: number, y: number) => {
    const p = clampToGround(x, y, edge);
    onChange({ ...field, fielders: field.fielders.map((f) => (f.id === id ? { ...f, ...p } : f)) });
  }, [field, onChange, edge]);

  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Field presets" className="flex flex-wrap gap-2">
        {FIELD_PRESETS.map((p) => (
          <button key={p} type="button" role="radio" aria-checked={preset === p}
            onClick={() => { onChange(presetField(p)); onPreset?.(p); }}
            className={`min-h-[44px] rounded-full px-4 text-sm font-semibold transition-colors duration-150 ${preset === p ? 'bg-[#C6FF1A] text-[#0A1024]' : 'bg-[#121A36] text-white hover:bg-[#1B2547]'}`}>
            {PRESET_LABEL[p]}
          </button>
        ))}
      </div>
      <div className="relative">
        <Scene3D mode="setter" label={top ? 'The field, top down' : 'The field, from behind the batter'} field={field} boundary={boundary} topDown={top} onFieldMove={move} />
        <button type="button" aria-pressed={top} onClick={() => setTop((v) => !v)}
          className="absolute right-2 top-2 min-h-[44px] rounded-full bg-[#0A1024]/85 px-4 text-sm font-bold text-white ring-1 ring-white/20">{top ? 'Tilted view' : 'Top down'}</button>
      </div>
      <p className="text-xs text-neutral-400">Drag a fielder to move them, or Tab to one and use the arrow keys. The dotted ring is 30 yards, the white line is the rope.</p>
    </div>
  );
}
