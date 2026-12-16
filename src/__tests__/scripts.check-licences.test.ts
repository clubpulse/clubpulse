import { execFileSync } from 'node:child_process';
import path from 'node:path';

// scripts/check-licences.mjs is an ES module, so it is exercised in a child node process.
const script = path.join(process.cwd(), 'scripts', 'check-licences.mjs');

function run(input: unknown): { problems: string[]; unused: string[]; copyleft: boolean[] } {
  const code = `
    const m = await import(${JSON.stringify('file://' + script)});
    const i = JSON.parse(process.argv[1]);
    const out = m.check(i);
    out.copyleft = ['AGPL-3.0', 'GPL-2.0-only', 'LGPL-3.0-or-later', 'MIT', '(MIT OR GPL-3.0)', 'Apache-2.0 AND LGPL-3.0-or-later', 'MIT AND GPL-2.0', '(GPL-2.0 OR AGPL-3.0)'].map(m.isCopyleft);
    console.log(JSON.stringify(out));`;
  return JSON.parse(execFileSync('node', ['--input-type=module', '-e', code, JSON.stringify(input)], { encoding: 'utf8' }));
}

const pyproject = 'dependencies = [\n  # a comment\n  "rtmlib==0.0.16",  # Apache\n  "ultralytics>=8.3",\n]\n';
const licences = { rtmlib: 'Apache-2.0', ultralytics: 'AGPL-3.0' };

describe('licence check', () => {
  it('flags AGPL and GPL but not LGPL, and allows a permissive choice in an OR', () => {
    expect(run({ locks: {}, pyproject: '', licences: {}, exceptions: [] }).copyleft).toEqual([true, true, false, false, false, false, true, true]);
  });

  it('fails on an AGPL Python dependency with no exception', () => {
    const r = run({ locks: {}, pyproject, licences, exceptions: [] });
    expect(r.problems).toEqual(['python ultralytics: AGPL-3.0']);
  });

  it('passes the same dependency once it has a listed exception', () => {
    const r = run({ locks: {}, pyproject, licences, exceptions: [{ ecosystem: 'python', name: 'ultralytics' }] });
    expect(r.problems).toEqual([]);
  });

  it('fails on a Python dependency whose licence is not recorded', () => {
    const r = run({ locks: {}, pyproject, licences: { ultralytics: 'AGPL-3.0' }, exceptions: [{ ecosystem: 'python', name: 'ultralytics' }] });
    expect(r.problems).toEqual(['python rtmlib: not listed in netlab/licences.json']);
  });

  it('fails on a GPL npm package in either tree and ignores LGPL', () => {
    const lock = { packages: { '': {}, 'node_modules/a': { license: 'GPL-3.0' }, 'node_modules/b': { license: 'LGPL-3.0-or-later' } } };
    const r = run({ locks: { expo: lock }, pyproject: '', licences: {}, exceptions: [] });
    expect(r.problems).toEqual(['npm (expo) a: GPL-3.0']);
  });

  it('reports an exception for a dependency that is gone', () => {
    const r = run({ locks: {}, pyproject: 'dependencies = [\n  "rtmlib==1"\n]\n', licences, exceptions: [{ ecosystem: 'python', name: 'ultralytics' }] });
    expect(r.unused).toEqual(['ultralytics']);
  });
});
