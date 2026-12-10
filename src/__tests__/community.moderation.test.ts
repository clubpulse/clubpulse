const create = jest.fn();
jest.mock('@/lib/ai/client', () => ({
  MODEL_FAST: 'test',
  getAnthropic: () => ({ messages: { create } }),
  extractText: (m: { text: string }) => m.text,
  parseJsonObject: (t: string) => { try { return JSON.parse(t); } catch { return null; } },
}));

import { checkContent } from '@/lib/community/moderation';

const ctx = { place: 'public', authorJunior: false, readerJunior: true } as const;
const KEY = process.env.ANTHROPIC_API_KEY;
let spy: jest.SpyInstance;
beforeEach(() => { spy = jest.spyOn(console, 'error').mockImplementation(() => undefined); });
afterEach(() => { spy.mockRestore(); create.mockReset(); if (KEY === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = KEY; });

describe('checkContent fails closed', () => {
  it('holds text when ANTHROPIC_API_KEY is not set', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const r = await checkContent('Great net session tonight', ctx);
    expect(r.status).toBe('held');
    expect(r.status === 'held' && r.held).toBe(true);
    expect(create).not.toHaveBeenCalled();
  });
  it('holds text when the AI call throws', async () => {
    process.env.ANTHROPIC_API_KEY = 'test';
    create.mockRejectedValue(new Error('down'));
    expect((await checkContent('Great net session tonight', ctx)).status).toBe('held');
  });
  it('holds text when the AI answer cannot be read', async () => {
    process.env.ANTHROPIC_API_KEY = 'test';
    create.mockResolvedValue({ text: 'not json' });
    expect((await checkContent('Great net session tonight', ctx)).status).toBe('held');
  });
  it('lets text through only when the AI explicitly allows it', async () => {
    process.env.ANTHROPIC_API_KEY = 'test';
    create.mockResolvedValue({ text: '{"allow": true}' });
    expect((await checkContent('Great net session tonight', ctx)).status).toBe('live');
  });
  it('holds text the AI refuses', async () => {
    process.env.ANTHROPIC_API_KEY = 'test';
    create.mockResolvedValue({ text: '{"allow": false, "reason": "No."}' });
    expect((await checkContent('Great net session tonight', ctx)).status).toBe('held');
  });
});

describe('checkContent says why the AI read gave no answer', () => {
  const lines = () => spy.mock.calls.map((c) => c.join(' '));
  const held = (r: Awaited<ReturnType<typeof checkContent>>) => r.status === 'held' && r.held === true && r.tell.startsWith('The safety check is busy');

  it('key not set: logs key_not_set, makes no call, still holds', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect(held(await checkContent('Hello', ctx))).toBe(true);
    expect(lines()).toEqual(['[community-safety] AI read gave no answer: reason=key_not_set']);
    expect(create).not.toHaveBeenCalled();
  });

  it('call threw: logs the error name, HTTP status and message, still holds', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-test-key-123';
    create.mockRejectedValue(Object.assign(new Error('401 invalid x-api-key'), { name: 'AuthenticationError', status: 401 }));
    expect(held(await checkContent('Hello', ctx))).toBe(true);
    expect(lines()).toEqual(['[community-safety] AI read gave no answer: reason=call_threw name=AuthenticationError status=401 message=401 invalid x-api-key']);
  });

  it('call threw with no HTTP status (network error): logs name and message without a status', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-test-key-123';
    create.mockRejectedValue(new TypeError('fetch failed'));
    expect(held(await checkContent('Hello', ctx))).toBe(true);
    expect(lines()).toEqual(['[community-safety] AI read gave no answer: reason=call_threw name=TypeError message=fetch failed']);
  });

  it('reply could not be read: logs only that, never the reply text, still holds', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-test-key-123';
    create.mockResolvedValue({ text: 'SECRET-REPLY not json' });
    expect(held(await checkContent('Hello', ctx))).toBe(true);
    expect(lines()).toEqual(['[community-safety] AI read gave no answer: reason=unreadable_reply']);
    create.mockResolvedValue({ text: '{"allow": "yes"}' });
    expect(held(await checkContent('Hello', ctx))).toBe(true);
    expect(lines().filter((l) => l.includes('unreadable_reply'))).toHaveLength(2);
  });

  it('never logs the post text or the key, even if an error message contains them', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-test-key-123';
    create.mockRejectedValue(Object.assign(new Error('bad request for "My unique post words" using sk-test-key-123'), { name: 'BadRequestError', status: 400 }));
    await checkContent('My unique post words', ctx);
    const out = lines().join('\n');
    expect(out).not.toContain('My unique post words');
    expect(out).not.toContain('sk-test-key-123');
    expect(out).toContain('status=400');
    expect(out).toContain('[removed]');
  });

  it('cuts a long error message short', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-test-key-123';
    create.mockRejectedValue(new Error('x'.repeat(500)));
    await checkContent('Hello', ctx);
    expect(lines()[0].length).toBeLessThan(300);
  });

  it('logs nothing when the AI answers', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-test-key-123';
    create.mockResolvedValue({ text: '{"allow": true}' });
    expect((await checkContent('Hello', ctx)).status).toBe('live');
    create.mockResolvedValue({ text: '{"allow": false, "reason": "No."}' });
    expect((await checkContent('Hello', ctx)).status).toBe('held');
    expect(spy).not.toHaveBeenCalled();
  });
});
