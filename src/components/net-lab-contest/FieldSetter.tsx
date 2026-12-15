'use client';

// The bowler sets the field once, on a top-down ground: a preset, then drag anyone to move them. Nine fielders, the keeper
// and the bowler, with the 30-yard ring and the rope marked. The batter sees the same field.
// Keyboard: focus a fielder (Tab) and use the arrow keys to move one metre, Shift for five.

import { useCallback, useRef, useState } from 'react';
import { BOUNDARY_RADIUS } from '@/lib/net-lab/contest/constants';
import { FIELD_PRESETS, PRESET_LABEL, clampToGround, presetField, type FieldPreset } from '@/lib/net-lab/contest/presets';
import type { Field } from '@/lib/net-lab/contest/types';
import { GroundSvg, Player } from './GroundSvg';

export function FieldSetter({ field, onChange, boundary = BOUNDARY_RADIUS, preset, onPreset }: {
  field: Field; onChange: (f: Field) => void; boundary?: number; preset?: FieldPreset | null; onPreset?: (p: FieldPreset) => void;
}) {
  const svg = useRef<SVGSVGElement | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const edge = boundary - 1.5;

  const move = useCallback((id: string, x: number, y: number) => {
    const p = clampToGround(x, y, edge);
    onChange({ ...field, fielders: field.fielders.map((f) => (f.id === id ? { ...f, ...p } : f)) });
  }, [field, onChange, edge]);

  const toGround = (event: React.PointerEvent) => {
    const el = svg.current;
    if (!el) return null;
    const pt = el.createSVGPoint();
    pt.x = event.clientX; pt.y = event.clientY;
    const m = el.getScreenCTM();
    if (!m) return null;
    const p = pt.matrixTransform(m.inverse());
    return { x: p.x, y: -p.y }; // the ground is drawn flipped so up the screen is towards the bowler
  };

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
      <GroundSvg boundary={boundary} label="The field, top down" svgRef={svg}
        onPointerMove={(e) => { if (!drag) return; const g = toGround(e); if (g) move(drag, g.x, g.y); }}
        onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)} onPointerLeave={() => setDrag(null)}>
        {field.fielders.map((f) => (
          <g key={f.id} tabIndex={0} role="button" aria-label={`${f.label ?? f.id}. Arrow keys move it.`}
            style={{ cursor: drag === f.id ? 'grabbing' : 'grab', outline: 'none' }}
            onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); setDrag(f.id); }}
            onKeyDown={(e) => {
              const k = e.shiftKey ? 5 : 1;
              const d = e.key === 'ArrowUp' ? [0, k] : e.key === 'ArrowDown' ? [0, -k] : e.key === 'ArrowLeft' ? [-k, 0] : e.key === 'ArrowRight' ? [k, 0] : null;
              if (d) { e.preventDefault(); move(f.id, f.x + d[0], f.y + d[1]); }
            }}>
            <circle cx={f.x} cy={f.y} r="4" fill="transparent" />
            <Player x={f.x} y={f.y} role={f.role} active={drag === f.id} size={3.1} label={f.role === 'fielder' ? f.label : undefined} />
          </g>
        ))}
      </GroundSvg>
      <p className="text-xs text-neutral-400">Drag a fielder to move them. The dashed ring is 30 yards, the white line is the rope.</p>
    </div>
  );
}
