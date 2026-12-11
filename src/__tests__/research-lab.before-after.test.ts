import { BEFORE_AFTER } from '@/components/research-lab/before-after';

const byId = (id: string) => BEFORE_AFTER.find((row) => row.id === id);

describe('Before vs Now copy', () => {
  it('keeps the six verified comparisons and no others', () => {
    expect(BEFORE_AFTER.map((row) => row.id)).toEqual(['bad-clips', 'moment', 'consistency', 'checks', 'angles', 'screen']);
  });

  it('uses the measured figures for bad clips, the moment, consistency, and checks', () => {
    expect(byId('bad-clips')?.left?.value).toBe('3 out of 5 were wrongly scored');
    expect(byId('bad-clips')?.right.value).toBe('0 out of 31, caught and rejected cleanly');
    expect(byId('moment')?.left).toBeUndefined();
    expect(byId('moment')?.detail).toContain('within 0.1 seconds');
    expect(byId('moment')?.right.value).toBe('34 out of 34 clips');
    expect(byId('consistency')?.left?.value).toBe('Swings up to 30 points');
    expect(byId('consistency')?.right.value).toBe('A tight 2 to 6 point range');
    expect(byId('checks')?.left?.value).toBe('72 of 81 passing');
    expect(byId('checks')?.right.value).toBe('81 of 81 passing, including 16 of 16 batting checks');
  });

  it('keeps the lab angle error next to the published phone figure, not as our own earlier score', () => {
    const angles = byId('angles');
    expect(angles?.left).toEqual({ label: 'Published phone tests', value: 'About 8.6 degrees' });
    expect(angles?.right).toEqual({ label: 'Our lab', value: '1.7 to 5.6 degrees average error' });
  });

  it('describes the screen as 22 international clips, front-on and side-on', () => {
    expect(byId('screen')?.left?.value).toBe('Basic 2D view only');
    expect(byId('screen')?.right.value).toBe('Side-by-side 2D overlay and 3D body models across 22 international bowling and batting clips, front-on and side-on');
  });

  it('stays in plain text: no em dash and no emoji', () => {
    const text = JSON.stringify(BEFORE_AFTER);
    expect(text).not.toMatch(/\u2014|\u2013/);
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
