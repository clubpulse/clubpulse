import { keyFrameList, type Manifest } from '@/lib/research-lab/mesh';

const base = { frames: 96, keyFrames: { deliveryStride: 15, release: 63, followThrough: 84 } } as Manifest;

describe('keyFrameList', () => {
  it('labels the key frame Contact for a batting clip', () => {
    const k = keyFrameList({ ...base, eventLabel: 'Contact' });
    expect(k.find((x) => x.frame === 63)?.label).toBe('Contact');
    expect(k.some((x) => x.label === 'Release')).toBe(false);
  });
  it('labels it Release when the manifest says Release or says nothing', () => {
    expect(keyFrameList({ ...base, eventLabel: 'Release' }).find((x) => x.frame === 63)?.label).toBe('Release');
    expect(keyFrameList(base).find((x) => x.frame === 63)?.label).toBe('Release');
  });
  it('keeps the stride frames and follow-through, in order, and follows the manifest frame count', () => {
    const k = keyFrameList({ ...base, frames: 60, keyFrames: { deliveryStride: 20, release: 31, followThrough: 45 } });
    expect(k.map((x) => x.frame)).toEqual([0, 20, 31, 40, 45]);
  });
});
