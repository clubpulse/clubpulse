// The iOS sign-up screen collects a date of birth (and a guardian email under 18) and sends them in the same
// sign-up metadata keys the web form uses, so the server can hold or open the Community correctly.
import fs from 'fs';
import path from 'path';
import { parseDobInput, isPlausibleIso, isUnder13, isUnder18, looksLikeEmail, ageFromIso } from '../../expo/lib/dob';
import { ageOn, isPlausibleDob } from '@/lib/community/age';

const today = new Date(Date.UTC(2026, 10, 30));

describe('parseDobInput', () => {
  it.each([['31/12/1990', '1990-12-31'], ['1/2/2001', '2001-02-01'], ['05-06-1999', '1999-06-05'], ['05.06.1999', '1999-06-05'], [' 29/02/2024 ', '2024-02-29']])('reads %s', (input, iso) => {
    expect(parseDobInput(input)).toBe(iso);
  });
  it.each(['', 'abc', '31/02/2000', '29/02/2023', '13/13/2000', '2000-01-01', '1/1/99', '31/12'])('rejects %s', (input) => {
    expect(parseDobInput(input)).toBeNull();
  });
});

describe('age rules match the server', () => {
  it.each(['2026-11-30', '2008-11-30', '2008-12-01', '2013-11-30', '2013-12-01', '1990-01-01', '2026-12-01', '1900-01-01', '2000-02-29'])('%s', (iso) => {
    expect(ageFromIso(iso, today)).toBe(ageOn(iso, today));
    expect(isPlausibleIso(iso, today)).toBe(isPlausibleDob(iso, today));
  });
  it('under 18 is the launch guardian-email line', () => {
    expect(isUnder18('2008-12-01', today)).toBe(true);
    expect(isUnder18('2008-11-30', today)).toBe(false);
  });

  it('under 13 is the old line', () => {
    expect(isUnder13('2013-12-01', today)).toBe(true);
    expect(isUnder13('2013-11-30', today)).toBe(false);
  });
  it('a future date is not believable', () => { expect(isPlausibleIso('2027-01-01', today)).toBe(false); });
  it('checks guardian emails', () => {
    expect(looksLikeEmail('parent@example.com')).toBe(true);
    expect(looksLikeEmail('parent@')).toBe(false);
  });
});

describe('the screen sends them', () => {
  const read = (p: string) => fs.readFileSync(path.join(__dirname, '../../expo', p), 'utf8');
  it('passes date_of_birth, phone and guardian_email as sign-up metadata', () => {
    const auth = read('hooks/useAuth.ts');
    expect(auth).toMatch(/date_of_birth: dateOfBirth/);
    expect(auth).toMatch(/phone: phone\.trim\(\)/);
    expect(auth).toMatch(/guardian_email:/);
  });
  it('will not submit without a believable date, a phone number, and a guardian email under 18', () => {
    const screen = read('app/auth/sign-up.tsx');
    expect(screen).toMatch(/!isPlausibleIso\(dob\)/);
    expect(screen).toContain('/^[+()\\d][\\d\\s()+-]{6,}$/');
    expect(screen).toContain('Enter a phone number we can reach you on.');
    expect(screen).toMatch(/under18 && !looksLikeEmail\(guardianEmail\)/);
    expect(screen).toMatch(/signUp\(email\.trim\(\), password, fullName, dob, phone\.trim\(\)/);
  });
  it('asks for a date of birth on the locked screen when that is why it is locked', () => {
    const screen = read('components/LockedScreen.tsx');
    expect(screen).toMatch(/reason === 'needs_dob'/);
    expect(screen).toContain('<DobEntry');
    expect(read('components/DobEntry.tsx')).toContain("'/api/account/date-of-birth'");
  });
  it('asks for a parent email on the locked screen when a parent has not confirmed', () => {
    const screen = read('components/LockedScreen.tsx');
    expect(screen).toMatch(/reason === 'needs_parent'/);
    expect(screen).toContain("'/api/account/guardian-consent'");
    expect(screen).toContain('>Send<');
  });
});
