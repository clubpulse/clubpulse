import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { INNER_RING_RADIUS } from '@/lib/net-lab/contest/constants';
import { MAX_LEG_SIDE, checkField, fromScreenX, isLegSide, legSideCount, moveFielder, outsideRingCount, resetField, toScreenX } from '@/lib/net-lab/contest/field-rules';
import { EDITOR_PRESET_LABEL, FIELD_PRESETS, presetField } from '@/lib/net-lab/contest/presets';
import { outcomeWord, resimLine, resimulate, stoppedBy } from '@/lib/net-lab/contest/resim';
import { SCENARIOS } from '@/lib/net-lab/contest/scenarios';
import type { Field } from '@/lib/net-lab/contest/types';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');
const scenario = (id: string) => SCENARIOS.find((s) => s.id === id)!;

describe('presets', () => {
  it('loads four one-tap presets with nine fielders, a keeper and a bowler, all legal', () => {
    expect(FIELD_PRESETS).toHaveLength(4);
    for (const p of FIELD_PRESETS) {
      const f = presetField(p);
      expect(f.fielders.filter((x) => x.role === 'fielder')).toHaveLength(9);
      expect(f.fielders.filter((x) => x.role === 'keeper')).toHaveLength(1);
      expect(f.fielders.filter((x) => x.role === 'bowler')).toHaveLength(1);
      expect(checkField(f).legal).toBe(true);
      expect(legSideCount(f)).toBeLessThanOrEqual(MAX_LEG_SIDE);
    }
    expect(Object.values(EDITOR_PRESET_LABEL)).toEqual(['Attacking', 'Powerplay', 'Defensive', 'Death']);
  });
  it('reset gives back a copy of the baseline', () => {
    const base = presetField('defensive');
    const copy = resetField(base);
    expect(copy).toEqual(base);
    expect(copy.fielders[0]).not.toBe(base.fielders[0]);
  });
});

describe('field constraints', () => {
  const field = presetField('balanced');
  const mover = field.fielders.find((f) => f.role === 'fielder' && f.x > 5)!;
  it('counts leg side and the ring', () => {
    expect(isLegSide(-1)).toBe(true);
    expect(isLegSide(0.2)).toBe(false);
    expect(outsideRingCount(field, INNER_RING_RADIUS)).toBeGreaterThanOrEqual(0);
  });
  it('refuses a sixth fielder on the leg side and leaves the field alone', () => {
    // put five on the leg side, then try for a sixth
    let f: Field = field;
    const off = f.fielders.filter((x) => x.role === 'fielder' && !isLegSide(x.x));
    for (const o of off) { const r = moveFielder(f, o.id, -20, 10 + off.indexOf(o), 65); f = r.field; }
    expect(legSideCount(f)).toBe(MAX_LEG_SIDE);
    const target = f.fielders.find((x) => x.role === 'fielder' && !isLegSide(x.x))!;
    const r = moveFielder(f, target.id, -25, 0, 65);
    expect(r.blocked).toMatch(/leg side/);
    expect(r.field).toBe(f);
  });
  it('lets a fielder already on the leg side move around it', () => {
    const leg = field.fielders.find((x) => x.role === 'fielder' && isLegSide(x.x))!;
    expect(moveFielder(field, leg.id, -30, 5, 65).blocked).toBeNull();
  });
  it('never moves the keeper or bowler and keeps a fielder inside the rope', () => {
    const k = field.fielders.find((f) => f.role === 'keeper')!;
    expect(moveFielder(field, k.id, 20, 20, 65).field).toBe(field);
    const far = moveFielder(field, mover.id, 500, 0, 65).field.fielders.find((f) => f.id === mover.id)!;
    expect(Math.hypot(far.x, far.y)).toBeLessThanOrEqual(63.5 + 1e-9);
  });
  it('flags a Powerplay field with more than two outside the ring', () => {
    const wide = presetField('defensive');
    expect(checkField(wide, { powerplay: true }).issues.join(' ')).toMatch(/Powerplay/);
    expect(checkField(wide).legal).toBe(true);
  });
  it('mirrors a left-hander for the drawing and back', () => {
    expect(toScreenX(10, 'RHB')).toBe(10);
    expect(toScreenX(10, 'LHB')).toBe(-10);
    expect(fromScreenX(toScreenX(7, 'LHB'), 'LHB')).toBe(7);
  });
});

describe('re-simulating a tracked shot', () => {
  const four = scenario('four');
  it('plays the same ball the same way every time', () => {
    const a = resimulate(four.input, four.field, four.format);
    const b = resimulate(four.input, four.field, four.format);
    expect(a?.word).toBe('4');
    expect(a?.call).toEqual(b?.call);
  });
  it('names the outcome words', () => {
    expect(outcomeWord('dot')).toBe('Dot');
    expect(outcomeWord('1')).toBe('1');
    expect(outcomeWord('6')).toBe('6');
    expect(outcomeWord('caught')).toBe('Wicket');
    expect(outcomeWord('lbw')).toBe('Wicket');
  });
  it('a fielder moved into the shot\'s path stops it, and moving them out gives the boundary back', () => {
    const base = resimulate(four.input, four.field)!;
    const flight = base.call.flight!;
    const spot = flight.points.find((p) => p.bounces > 0 && Math.hypot(p.x, p.y) > 30 && Math.hypot(p.x, p.y) < 45)!;
    expect(spot).toBeTruthy();
    const mover = four.field.fielders.find((f) => f.id === 'f-sq-leg')!;
    const blocked: Field = { ...four.field, fielders: four.field.fielders.map((f) => (f.id === mover.id ? { ...f, x: spot.x, y: spot.y } : f)) };
    const stopped = resimulate(four.input, blocked)!;
    expect(stopped.word).not.toBe('4');
    expect(stopped.by?.name).toBe(mover.label);
    expect(resimLine(stopped)).toContain(mover.label as string);
    const back = resimulate(four.input, four.field)!;
    expect(back.word).toBe('4');
    expect(back.by).toBeNull();
  });
  it('a catch is taken only while the fielder is under the ball', () => {
    const c = scenario('caught');
    const taken = resimulate(c.input, c.field)!;
    expect(taken.word).toBe('Wicket');
    expect(taken.call.outcome).toBe('caught');
    const catcher = taken.call.endedAt!.fielderId!;
    expect(stoppedBy(taken.call, c.field)).toMatchObject({ how: 'caught' });
    const away: Field = { ...c.field, fielders: c.field.fielders.map((f) => (f.id === catcher ? { ...f, x: 50, y: 40 } : f)) };
    expect(resimulate(c.input, away)!.call.outcome).not.toBe('caught');
    expect(resimulate(c.input, c.field)!.call).toEqual(taken.call);
  });
  it('gives nothing for a ball that could not be called', () => {
    expect(resimulate({ delivery: null, foot: null, shot: null }, four.field)).toBeNull();
  });
});

describe('editor and session wiring', () => {
  it('renders the oval, hand toggle, presets, ring toggle and reset', async () => {
    const { FieldEditor } = await import('@/components/net-lab-contest/FieldEditor');
    const f = presetField('balanced');
    const html = renderToStaticMarkup(React.createElement(FieldEditor, { field: f, onChange: () => undefined, baseline: f, hand: 'RHB', onHand: () => undefined }));
    for (const t of ['RHB', 'LHB', 'Attacking', 'Powerplay', 'Defensive', 'Death', 'Powerplay ring', 'Reset', 'Leg side 4 of 5']) expect(html).toContain(t);
    expect((html.match(/data-fielder=/g) ?? []).length).toBe(11);
    expect((html.match(/data-fixed="true"/g) ?? []).length).toBe(2);
  });
  it('the session keeps the custom field across balls and never writes it to the account', () => {
    const s = read('src/components/net-lab-contest/SessionClient.tsx');
    expect(s).toContain('WhatIfPanel');
    expect(s).toContain('sessionStorage');
    expect(s).not.toMatch(/fetch\([^)]*custom/i);
  });
  it('the panel re-runs the shared engine and shows the result and who stopped it', () => {
    const w = read('src/components/net-lab-contest/WhatIfPanel.tsx');
    expect(w).toContain("from '@/lib/net-lab/contest/resim'");
    expect(w).toContain('Play this ball against a new field');
    expect(w).toContain('Simulated result');
    expect(read('src/lib/net-lab/contest/resim.ts')).toContain("import { decide } from './engine'");
  });
});
