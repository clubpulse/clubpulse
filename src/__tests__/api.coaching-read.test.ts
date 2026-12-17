// The under-13 film consent gate has its own tests (film-consent.routes.test.ts); here the player is an adult.
jest.mock('@/lib/academy-v1/server', () => ({ refuseIfFilmConsentMissing: async () => null }));
/**
 * Tests for POST /api/analysis/coaching-read
 *
 * The route: accepts ball-track data → calls Anthropic API server-side
 * → returns a short plain-English read: structured fields plus a two-line paragraph.
 *
 * We mock the Anthropic SDK so no real API calls are made.
 */

import { NextRequest } from 'next/server';

// ── Mock Anthropic SDK ────────────────────────────────────────────────────────

const mockCreate = jest.fn();

jest.mock('@anthropic-ai/sdk', () => {
  return jest.fn().mockImplementation(() => ({
    messages: { create: (...args: unknown[]) => mockCreate(...args) },
  }));
});

// ── Mock sign-in and paid access ─────────────────────────────────────────────

const mockAuth = jest.fn();
const mockAccess = jest.fn();
// The consent gate has its own tests (upload-consent.test.ts); these tests are about what the route does after it
jest.mock('@/lib/safeguarding/upload-consent-server', () => ({ requireUploadConsent: async () => null }));
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...args: unknown[]) => mockAuth(...args) }));
jest.mock('@/lib/billing/access', () => ({ getPaidAccess: (...args: unknown[]) => mockAccess(...args) }));

beforeEach(() => {
  mockAuth.mockResolvedValue({ user: { id: 'user-1', email: 'player@example.org' } });
  mockAccess.mockResolvedValue({ allowed: true, reason: 'open' });
});

// ── Import AFTER mock ─────────────────────────────────────────────────────────

import { POST } from '@/app/api/analysis/coaching-read/route';

// ── Helpers ───────────────────────────────────────────────────────────────────

interface CoachingBody {
  speed_kph?:    number | null;
  swing_px?:     number;
  bounce_frame?: number | null;
  detections?:   number;
  frames?:       number;
  white_ball?:   boolean;
}

function makeRequest(body: CoachingBody): NextRequest {
  return new NextRequest('http://localhost/api/analysis/coaching-read', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
  });
}

const SAMPLE_BODY: CoachingBody = {
  speed_kph:    128.4,
  swing_px:     18,
  bounce_frame: 55,
  detections:   90,
  frames:       120,
  white_ball:   false,
};

const MOCK_READ = {
  wentWell: 'Good pace and a clear away shape.',
  oneFix: 'Pitch the ball fuller more often.',
  nextDrill: 'Bowl twelve balls at a cone on a good length.',
};
const MOCK_PARAGRAPH = 'Good pace and a clear away shape.\nPitch the ball fuller more often.';

function mockAnthropicSuccess(text: string = JSON.stringify(MOCK_READ)) {
  mockCreate.mockResolvedValue({
    content: [{ type: 'text', text }],
  });
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('POST /api/analysis/coaching-read', () => {
  it('returns 200 with a coaching paragraph on success', async () => {
    mockAnthropicSuccess();

    const res  = await POST(makeRequest(SAMPLE_BODY));
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.paragraph).toBe(MOCK_PARAGRAPH);
    expect(body.summary).toEqual(MOCK_READ);
  });

  it('falls back to a calm short read when Coach AI sends something that does not fit', async () => {
    mockAnthropicSuccess('This delivery measured 0.51 at the release point, which is a really long and rambling answer that nobody should read.');
    const body = await (await POST(makeRequest(SAMPLE_BODY))).json();
    expect(body.summary.wentWell.split(' ').length).toBeLessThanOrEqual(12);
    expect(body.summary.oneFix.split(' ').length).toBeLessThanOrEqual(14);
    expect(body.paragraph.split('\n')).toHaveLength(2);
    expect(body.paragraph).not.toMatch(/\d\.\d/);
  });

  it('rejects a read with raw decimals or too many words', async () => {
    mockAnthropicSuccess(JSON.stringify({ ...MOCK_READ, oneFix: 'Your release was 0.51 off where it should be.' }));
    const body = await (await POST(makeRequest(SAMPLE_BODY))).json();
    expect(body.summary.oneFix).not.toMatch(/\d\.\d/);
  });

  it('asks for a short plain read with no raw decimals in the prompt', async () => {
    mockAnthropicSuccess();
    await POST(makeRequest(SAMPLE_BODY));
    const prompt: string = mockCreate.mock.calls[0][0].messages[0].content;
    expect(prompt).toContain('"wentWell"');
    expect(prompt).toContain('"nextDrill"');
    expect(prompt).toContain('about 40 words');
    expect(prompt).not.toMatch(/\d+\.\d+/);
  });

  it('calls the Anthropic messages.create with claude-haiku model', async () => {
    mockAnthropicSuccess();
    await POST(makeRequest(SAMPLE_BODY));

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'claude-haiku-4-5-20251001' })
    );
  });

  it('includes speed, swing and bounce data in the prompt', async () => {
    mockAnthropicSuccess();
    await POST(makeRequest(SAMPLE_BODY));

    const call = mockCreate.mock.calls[0][0];
    const prompt: string = call.messages[0].content;

    expect(prompt).toContain('128 km/h');
    expect(prompt).toContain('away from the batter');
    expect(prompt).toContain('Bounce: seen');
  });

  it('handles null speed_kph gracefully in the prompt', async () => {
    mockAnthropicSuccess();
    await POST(makeRequest({ ...SAMPLE_BODY, speed_kph: null }));

    const prompt: string = mockCreate.mock.calls[0][0].messages[0].content;
    expect(prompt).toContain('not clear');
  });

  it('reports straight when |swing_px| < 5', async () => {
    mockAnthropicSuccess();
    await POST(makeRequest({ ...SAMPLE_BODY, swing_px: 2 }));

    const prompt: string = mockCreate.mock.calls[0][0].messages[0].content;
    expect(prompt).toContain('straight');
  });

  it('reports in-swing for negative swing_px', async () => {
    mockAnthropicSuccess();
    await POST(makeRequest({ ...SAMPLE_BODY, swing_px: -22 }));

    const prompt: string = mockCreate.mock.calls[0][0].messages[0].content;
    expect(prompt).toContain('in towards the batter');
  });

  it('notes white ball in the prompt when white_ball=true', async () => {
    mockAnthropicSuccess();
    await POST(makeRequest({ ...SAMPLE_BODY, white_ball: true }));

    const prompt: string = mockCreate.mock.calls[0][0].messages[0].content;
    expect(prompt).toContain('white');
  });

  it('calculates and includes detection coverage percentage', async () => {
    mockAnthropicSuccess();
    // 90 / 120 = 75%
    await POST(makeRequest({ ...SAMPLE_BODY, detections: 90, frames: 120 }));

    const prompt: string = mockCreate.mock.calls[0][0].messages[0].content;
    expect(prompt).toContain('75 percent');
  });

  it('returns 500 when the Anthropic SDK throws', async () => {
    mockCreate.mockRejectedValue(new Error('rate limit'));

    const res = await POST(makeRequest(SAMPLE_BODY));
    expect(res.status).toBe(500);

    const body = await res.json();
    expect(body.error).toMatch(/failed to generate/i);
  });

  it('limits the response to max_tokens: 250', async () => {
    mockAnthropicSuccess();
    await POST(makeRequest(SAMPLE_BODY));

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ max_tokens: 250 })
    );
  });
});

describe('POST /api/analysis/coaching-read: who may call it', () => {
  it('refuses someone who is not signed in, without calling the AI', async () => {
    mockAuth.mockResolvedValue({ user: null });
    const res = await POST(makeRequest({ speed_kph: 100, swing_px: 0, detections: 10, frames: 20 }));
    expect(res.status).toBe(401);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('refuses a signed-in player with no paid access, without calling the AI', async () => {
    mockAccess.mockResolvedValue({ allowed: false, reason: 'none' });
    const res = await POST(makeRequest({ speed_kph: 100, swing_px: 0, detections: 10, frames: 20 }));
    expect(res.status).toBe(402);
    expect(mockCreate).not.toHaveBeenCalled();
  });
});
