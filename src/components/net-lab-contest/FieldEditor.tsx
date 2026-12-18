'use client';

// A flat top-down cricket oval to set a custom field on a phone: 30-yard ring, rope, pitch, the keeper and bowler fixed, nine fielders to place.
// Drag a fielder, or tap one and then tap the spot. Arrow keys move a selected fielder 1 m (Shift: 5 m). Four presets, a hand toggle, a Powerplay
// ring and a reset. Uses the contest's own Field; the leg-side limit is enforced by moveFielder.

import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { BOUNDARY_RADIUS, INNER_RING_RADIUS, PITCH_LENGTH } from '@/lib/net-lab/contest/constants';
import { MAX_LEG_SIDE, POWERPLAY_MAX_OUTSIDE, checkField, fromScreenX, moveFielder, resetField, toScreenX } from '@/lib/net-lab/contest/field-rules';
import { EDITOR_PRESET_LABEL } from '@/lib/net-lab/contest/presets';
import { FIELD_PRESETS, presetField, type FieldPreset } from '@/lib/net-lab/contest/presets';
import type { Field } from '@/lib/net-lab/contest/types';

const INK = '#0A1024', PANEL = '#121A36', LIME = '#C6FF1A', CREAM = '#F0E2BE', PINK = '#F8509A', TEAL = '#2DD4BF';
const chip = (on: boolean) => `min-h-[44px] rounded-full px-4 text-sm font-semibold transition-colors duration-150 ${on ? 'bg-[#C6FF1A] text-[#0A1024]' : 'bg-[#121A36] text-white ring-1 ring-white/15 hover:bg-[#1B2547]'}`;

export function FieldEditor({ field, onChange, baseline, hand, onHand, boundary = BOUNDARY_RADIUS }: {
  field: Field; onChange: (f: Field) => void; /** What Reset returns to */ baseline: Field;
  hand: 'RHB' | 'LHB'; onHand: (h: 'RHB' | 'LHB') => void; boundary?: number;
}) {
  const svg = useRef<SVGSVGElement | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [powerplay, setPowerplay] = useState(false);
  const [preset, setPreset] = useState<FieldPreset | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const check = checkField(field, { powerplay });
  const edge = boundary + 4;

  // Screen point -> ground metres (bowler at the top)
  const toGround = useCallback((e: { clientX: number; clientY: number }) => {
    const el = svg.current;
    const m = el?.getScreenCTM();
    if (!el || !m) return null;
    const pt = el.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(m.inverse());
    return { x: fromScreenX(p.x, hand), y: -p.y };
  }, [hand]);

  const place = (id: string, x: number, y: number) => {
    const r = moveFielder(field, id, x, y, boundary);
    setNote(r.blocked);
    if (r.field !== field) { onChange(r.field); setPreset(null); }
  };

  const onPointerDown = (id: string) => (e: PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    setPicked(id); setDragging(id); setNote(null);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const g = toGround(e);
    if (g) place(dragging, g.x, g.y);
  };
  const onPointerUp = () => setDragging(null);
  // Tap-to-place: with a fielder picked, a tap on the ground puts them there
  const onGroundTap = (e: PointerEvent) => {
    if (!picked || dragging) return;
    const g = toGround(e);
    if (g) place(picked, g.x, g.y);
  };
  const onKey = (id: string) => (e: KeyboardEvent) => {
    const step = e.shiftKey ? 5 : 1;
    const f = field.fielders.find((x) => x.id === id);
    if (!f) return;
    // Arrow directions are as drawn: right is the screen's right, up is towards the bowler
    const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
    const dy = e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    place(id, f.x + fromScreenX(dx, hand), f.y + dy);
  };

  const applyPreset = (p: FieldPreset) => { onChange(presetField(p)); setPreset(p); setPicked(null); setNote(null); };

  return (
    <div className="space-y-3" data-field-editor>
      <div className="flex flex-wrap items-center gap-2">
        <div role="radiogroup" aria-label="Batter's hand" className="flex gap-1 rounded-full bg-[#0A1024] p-1 ring-1 ring-white/15">
          {(['RHB', 'LHB'] as const).map((h) => (
            <button key={h} type="button" role="radio" aria-checked={hand === h} onClick={() => onHand(h)}
              className={`min-h-[40px] min-w-[56px] rounded-full px-3 text-sm font-bold ${hand === h ? 'bg-[#C6FF1A] text-[#0A1024]' : 'text-white'}`}>{h}</button>
          ))}
        </div>
        <button type="button" aria-pressed={powerplay} onClick={() => setPowerplay((v) => !v)} className={chip(powerplay)}>Powerplay ring</button>
        <button type="button" onClick={() => { onChange(resetField(baseline)); setPreset(null); setPicked(null); setNote(null); }} className={chip(false)}>Reset</button>
      </div>

      <div role="radiogroup" aria-label="Field presets" className="flex flex-wrap gap-2">
        {FIELD_PRESETS.map((p) => (
          <button key={p} type="button" role="radio" aria-checked={preset === p} onClick={() => applyPreset(p)} className={chip(preset === p)}>{EDITOR_PRESET_LABEL[p]}</button>
        ))}
      </div>

      <svg ref={svg} viewBox={`${-edge} ${-edge} ${edge * 2} ${edge * 2}`} role="group" aria-label="The field from above, bowler at the top"
        onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onPointerDown={onGroundTap}
        style={{ width: '100%', maxHeight: 520, touchAction: 'none', display: 'block', background: PANEL, borderRadius: 24 }}>
        <circle r={boundary} fill="#12331F" stroke="#FFFFFF" strokeWidth={0.7} />
        <circle r={INNER_RING_RADIUS} fill="none" stroke={powerplay ? LIME : '#FFFFFF'} strokeOpacity={powerplay ? 0.9 : 0.5} strokeWidth={powerplay ? 0.9 : 0.5} strokeDasharray="2 2" />
        <rect x={-1.52} y={-PITCH_LENGTH / 2} width={3.05} height={PITCH_LENGTH} fill={CREAM} opacity={0.85} rx={0.4} />
        <text x={0} y={-PITCH_LENGTH / 2 - 3} textAnchor="middle" fontSize={4} fill="#FFFFFF" opacity={0.7}>Batter</text>
        <text x={0} y={PITCH_LENGTH / 2 + 6} textAnchor="middle" fontSize={4} fill="#FFFFFF" opacity={0.7}>Bowler</text>
        <text x={toScreenX(boundary - 6, hand)} y={-boundary + 12} textAnchor="middle" fontSize={4} fill="#FFFFFF" opacity={0.55}>Off</text>
        <text x={toScreenX(-(boundary - 6), hand)} y={-boundary + 12} textAnchor="middle" fontSize={4} fill="#FFFFFF" opacity={0.55}>Leg</text>
        {field.fielders.map((f) => {
          const fixed = f.role !== 'fielder';
          const sx = toScreenX(f.x, hand), sy = -f.y;
          const on = picked === f.id;
          return (
            <g key={f.id} data-fielder={f.id} data-fixed={fixed ? 'true' : undefined} transform={`translate(${sx} ${sy})`}
              tabIndex={fixed ? -1 : 0} role={fixed ? undefined : 'button'} aria-label={fixed ? f.label : `${f.label ?? 'Fielder'}. Arrow keys to move.`}
              onKeyDown={fixed ? undefined : onKey(f.id)} onFocus={fixed ? undefined : () => setPicked(f.id)}
              onPointerDown={fixed ? undefined : onPointerDown(f.id)} style={{ cursor: fixed ? 'default' : 'grab', outline: 'none' }}>
              {!fixed && <circle r={8} fill="transparent" />}
              <circle r={on ? 3.8 : 3.2} fill={fixed ? CREAM : on ? LIME : TEAL} stroke={INK} strokeWidth={0.6} />
            </g>
          );
        })}
      </svg>

      <ul className="flex flex-wrap gap-2 text-xs font-semibold" aria-label="Field checks">
        <li data-check="leg" className={`rounded-full px-3 py-1 ring-1 ${check.legSide > MAX_LEG_SIDE ? 'text-[#F8509A] ring-[#F8509A]' : 'text-white ring-white/20'}`}>Leg side {check.legSide} of {MAX_LEG_SIDE}</li>
        {powerplay && <li data-check="ring" className={`rounded-full px-3 py-1 ring-1 ${check.outside > POWERPLAY_MAX_OUTSIDE ? 'text-[#F8509A] ring-[#F8509A]' : 'text-[#C6FF1A] ring-[#C6FF1A]/50'}`}>Outside the ring {check.outside} of {POWERPLAY_MAX_OUTSIDE}</li>}
      </ul>
      {(note || check.issues.length > 0) && <p role="alert" className="text-sm text-[#F8509A]">{note ?? check.issues[0]}</p>}
      <p className="text-xs text-neutral-400">Drag a fielder, or tap one then tap a spot. The dotted ring is 30 yards, the white line is the rope. The keeper and bowler stay put.</p>
    </div>
  );
}
