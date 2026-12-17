import { mayPlayContest, playerIsUnder18 } from '@/lib/net-lab/contest/opponents';

const adult = { hasProfile: true, dateOfBirth: '1990-01-01', ageYears: null, clubJunior: false, clubAdult: false };
const junior = { hasProfile: true, dateOfBirth: '2014-06-01', ageYears: null, clubJunior: false, clubAdult: false };

describe('contest opponents', () => {
  it('treats a club junior mark, a young date of birth, age_years and an unknown age as under 18', () => {
    expect(playerIsUnder18(adult)).toBe(false);
    expect(playerIsUnder18(junior)).toBe(true);
    expect(playerIsUnder18({ ...adult, clubJunior: true })).toBe(true);
    expect(playerIsUnder18({ hasProfile: true, dateOfBirth: null, ageYears: 16, clubJunior: false, clubAdult: false })).toBe(true);
    expect(playerIsUnder18({ hasProfile: true, dateOfBirth: null, ageYears: null, clubJunior: false, clubAdult: true })).toBe(false);
    expect(playerIsUnder18({ hasProfile: true, dateOfBirth: null, ageYears: null, clubJunior: false, clubAdult: false })).toBe(true);
    expect(playerIsUnder18({ hasProfile: false, dateOfBirth: null, ageYears: null, clubJunior: false, clubAdult: false })).toBe(true);
  });

  it('allows the same age group and refuses a missing profile or a cross-age opponent', () => {
    expect(mayPlayContest({ exists: true, under18: false }, { exists: true, under18: false }).ok).toBe(true);
    expect(mayPlayContest({ exists: true, under18: true }, { exists: true, under18: true }).ok).toBe(true);
    expect(mayPlayContest({ exists: true, under18: false }, { exists: false, under18: true })).toMatchObject({ ok: false, status: 404 });
    expect(mayPlayContest({ exists: true, under18: false }, { exists: true, under18: true })).toMatchObject({ ok: false, status: 403 });
  });
});
