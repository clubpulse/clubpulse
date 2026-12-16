/** @jest-environment node */
jest.mock('server-only', () => ({}));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
import { isRtmModelName, rtmModelLink } from '@/lib/models/rtm-models';

describe('rtm model links', () => {
  it('knows only the two model names', () => {
    expect(isRtmModelName('rtmpose-m')).toBe(true);
    expect(isRtmModelName('rtmdet-person')).toBe(true);
    for (const bad of ['', '../x', 'rtmpose-x', 'rtmpose-m/end2end.onnx']) expect(isRtmModelName(bad)).toBe(false);
  });
  it('uses the CDN folder when one is set, https only', async () => {
    expect(await rtmModelLink('rtmpose-m', { RTM_MODEL_BASE_URL: 'https://cdn.example/rtm/' })).toBe('https://cdn.example/rtm/rtmpose-m/end2end.onnx');
    expect(await rtmModelLink('rtmpose-m', { RTM_MODEL_BASE_URL: 'http://cdn.example/rtm' })).toBeNull();
  });
  it('otherwise signs the file in the private bucket, and is null when it is not there', async () => {
    const asked: string[] = [];
    expect(await rtmModelLink('rtmdet-person', {}, async (p) => { asked.push(p); return 'https://x.supabase.co/signed'; })).toBe('https://x.supabase.co/signed');
    expect(asked).toEqual(['rtmdet-person/end2end.onnx']);
    expect(await rtmModelLink('rtmdet-person', {}, async () => null)).toBeNull();
  });
});
