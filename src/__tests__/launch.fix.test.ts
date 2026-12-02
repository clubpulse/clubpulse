import { pickFix } from '@/lib/launch/fix';
const m = (key: string, label: string, score: number, excused = false) => ({ key, label, value: 1, score, excused });
const a = { mode: 'batting', overall: 71.6, metrics: [m('a', 'Head position', 80), m('b', 'Hip rotation', 42), m('c', 'Wrist cock', 10, true)] };
describe('pickFix', () => {
  it('picks the weakest measured thing and ignores excused marks', () => {
    expect(pickFix(a, null)).toEqual({ mark: 72, before: null, fixKey: 'b', fixLabel: 'Hip rotation', fixScore: 42, fixBefore: null });
  });
  it('gives the before and after for that same thing', () => {
    expect(pickFix(a, { ...a, overall: 60, metrics: [m('b', 'Hip rotation', 30)] })).toMatchObject({ before: 60, fixScore: 42, fixBefore: 30 });
  });
  it('copes with no measurements', () => { expect(pickFix({ mode: 'batting', overall: 50, metrics: [] }, null).fixKey).toBeNull(); });
});
