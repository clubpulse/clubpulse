import { cleanChallengeScore, cleanMessage, coachAccess, consentRecord, isConsentChoice, mayChat } from '@/lib/launch/rules';

describe('coach access', () => {
  it('is limited until a DBS check is valid and in date', () => {
    expect(coachAccess([], '2026-12-02')).toBe('limited');
    expect(coachAccess([{ status: 'pending', expiry_date: null }], '2026-12-02')).toBe('limited');
    expect(coachAccess([{ status: 'valid', expiry_date: '2026-12-01' }], '2026-12-02')).toBe('limited');
    expect(coachAccess([{ status: 'valid', expiry_date: '2027-01-01' }], '2026-12-02')).toBe('full');
  });
  it('stops a limited coach messaging an under-18, and needs a booking', () => {
    expect(mayChat({ hasBooking: true, studentJunior: true, coachAccess: 'limited' }).ok).toBe(false);
    expect(mayChat({ hasBooking: true, studentJunior: false, coachAccess: 'limited' }).ok).toBe(true);
    expect(mayChat({ hasBooking: false, studentJunior: false, coachAccess: 'full' }).ok).toBe(false);
  });
});
describe('messages, consent and scores', () => {
  it('cleans a message', () => {
    expect(cleanMessage('  hi ')).toEqual({ ok: true, body: 'hi' });
    expect(cleanMessage('   ').ok).toBe(false);
    expect(cleanMessage('x'.repeat(1001)).ok).toBe(false);
  });
  it('maps pause, withdraw and resume to the consent trail', () => {
    expect(isConsentChoice('pause') && isConsentChoice('withdraw') && isConsentChoice('resume')).toBe(true);
    expect(isConsentChoice('delete')).toBe(false);
    expect(consentRecord('pause')).toEqual({ action: 'withdrawn', notes: 'paused' });
    expect(consentRecord('withdraw')).toEqual({ action: 'withdrawn', notes: 'withdrawn' });
    expect(consentRecord('resume')).toEqual({ action: 'granted', notes: 'resumed' });
  });
  it('only takes whole scores from 0 to 1000', () => {
    expect(cleanChallengeScore(0)).toBe(0); expect(cleanChallengeScore(1000)).toBe(1000);
    expect(cleanChallengeScore(1001)).toBeNull(); expect(cleanChallengeScore(2.5)).toBeNull(); expect(cleanChallengeScore('5')).toBeNull();
  });
});
