import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const root = join(__dirname, '../..');
const script = join(root, 'scripts/check-banned-stack.mjs');
const word = ['media', 'pipe'].join('');

function scan(text: string): { line: number }[] {
  return JSON.parse(execFileSync('node', [script, '--stdin'], { input: text, encoding: 'utf8' }));
}

describe('RTM is the only pose and detection stack', () => {
  it('finds the retired library however it is written', () => {
    expect(scan(`import { X } from '@${word}/tasks-vision';`)).toHaveLength(1);
    expect(scan(`pip install ${word} opencv-python-headless`)).toHaveLength(1);
    expect(scan(`${word.toUpperCase()} Pose`)).toHaveLength(1);
    expect(scan(`https://storage.googleapis.com/${word}-models/x.task`)).toHaveLength(1);
    expect(scan('"onnxruntime-web": "^1.0.0"\nRTMPose-m')).toHaveLength(0);
  });

  it('finds nothing in the repository: source, scripts, mobile app, services, manifests and lockfiles', () => {
    const out = execFileSync('node', [script], { cwd: root, encoding: 'utf8' });
    expect(out).toMatch(/^No retired pose library in \d+ files\./);
  });
});
