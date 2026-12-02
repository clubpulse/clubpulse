const getRequestAuth = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => getRequestAuth(...a) }));
jest.mock('@/lib/account/lock', () => ({ refuseIfLocked: async () => null }));
import { NextRequest } from 'next/server';
import { sampleKeypoints, validKeypoints } from '@/lib/analysis/keypoints';
import { GET, POST } from '@/app/api/academy/quiz/route';

const body = () => Array.from({ length: 33 }, (_, i) => ({ x: i / 100, y: 0.5, z: 0.123456 }));
describe('keypoints', () => {
  it('samples at most 24 evenly spaced frames, 33 points each, to 3 decimals', () => {
    const k = sampleKeypoints(Array.from({ length: 100 }, body));
    expect(k).toHaveLength(24); expect(k[0]).toHaveLength(33); expect(k[0][5]).toEqual([0.05, 0.5, 0.123]);
    expect(validKeypoints(k)).not.toBeNull();
  });
  it('skips short frames and gives nothing for nothing', () => {
    expect(sampleKeypoints([[{ x: 0, y: 0 }]])).toEqual([]);
    expect(sampleKeypoints([])).toEqual([]);
  });
  it('rejects malformed saved data', () => {
    expect(validKeypoints(null)).toBeNull(); expect(validKeypoints([[[1, 2]]])).toBeNull(); expect(validKeypoints([])).toBeNull();
  });
});
describe('quiz route', () => {
  beforeEach(() => getRequestAuth.mockResolvedValue({ user: { id: 'u' } }));
  it('serves three questions and never the answers', async () => {
    const j = await (await GET(new NextRequest('http://x/api/academy/quiz'))).json();
    expect(j.questions).toHaveLength(3); expect(JSON.stringify(j)).not.toMatch(/answer/);
  });
  it('grades on the server and refuses a bad answer set', async () => {
    const post = (answers: unknown) => POST(new NextRequest('http://x/api/academy/quiz', { method: 'POST', body: JSON.stringify({ answers }), headers: { 'content-type': 'application/json' } }));
    expect((await post([0, 1])).status).toBe(400); expect((await post([0, 1, 5])).status).toBe(400);
    const r = await (await post([0, 0, 0])).json();
    expect(r.right).toHaveLength(3); expect(r.correct).toBe(r.right.filter((x: number) => x === 0).length);
  });
});
