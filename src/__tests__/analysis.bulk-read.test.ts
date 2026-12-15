import { BULK_BALL_LIMIT, BULK_READ_MS, SINGLE_CLIP_READ_MS, clipReadNotice, readWindowMs, seekStepSeconds, videoWasCut } from '@/lib/analysis/clip-read';

describe('bulk clip reading', () => {
  it('gives a bulk session a minute a ball, and a single clip three minutes', () => {
    expect(BULK_BALL_LIMIT).toBe(18);
    expect(readWindowMs(false)).toBe(SINGLE_CLIP_READ_MS);
    expect(readWindowMs(false)).toBe(180_000);
    expect(readWindowMs(true)).toBe(BULK_READ_MS);
    expect(readWindowMs(true)).toBe(18 * 60_000);
  });

  it('keeps a short clip at thirty frames a second and a long bulk session near ten', () => {
    expect(seekStepSeconds(10, false)).toBeCloseTo(1 / 30);
    expect(seekStepSeconds(18 * 60, true)).toBeCloseTo(0.1);
    expect(seekStepSeconds(30, true)).toBeCloseTo(1 / 30);
  });

  it('notices when the file continues past the read, and when more than 18 balls were found', () => {
    expect(videoWasCut(18 * 60, 18 * 60)).toBe(false);
    expect(videoWasCut(18 * 60 + 1, 18 * 60)).toBe(true);
    expect(videoWasCut(Number.NaN, 180)).toBe(false);
    expect(clipReadNotice({ bulk: true, cutShort: false, ballsFound: 6 })).toBeNull();
    expect(clipReadNotice({ bulk: true, cutShort: true, ballsFound: 6 })).toMatch(/first 18 minutes/);
    expect(clipReadNotice({ bulk: true, cutShort: true, ballsFound: 6 })).toMatch(/later balls were not marked/);
    expect(clipReadNotice({ bulk: false, cutShort: true, ballsFound: 1 })).toMatch(/first 3 minutes/);
    expect(clipReadNotice({ bulk: true, cutShort: false, ballsFound: 19 })).toMatch(/first 18 are marked/);
    expect(clipReadNotice({ bulk: true, cutShort: true, ballsFound: 20 })).toMatch(/more than 18 balls/);
  });
});
