// Date of birth for the sign-up screen. The server decides who is a junior from this, so it must be a real date.
// Mirrors ageOn / isPlausibleDob in src/lib/community/age.ts (the app does not import from the web code).

/** "31/12/1990", "31-12-1990" or "31.12.1990" (day first) to "1990-12-31". Null when it is not a real date. */
export function parseDobInput(text: string): string | null {
  const m = /^\s*(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{4})\s*$/.exec(text);
  if (!m) return null;
  const d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
  const born = new Date(Date.UTC(y, mo - 1, d));
  if (born.getUTCFullYear() !== y || born.getUTCMonth() !== mo - 1 || born.getUTCDate() !== d) return null;
  return `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Whole years old on a day, from an ISO date. */
export function ageFromIso(iso: string, today: Date = new Date()): number {
  const [y, mo, d] = iso.split('-').map(Number);
  let age = today.getUTCFullYear() - y;
  if (today.getUTCMonth() < mo - 1 || (today.getUTCMonth() === mo - 1 && today.getUTCDate() < d)) age--;
  return age;
}

/** A believable date of birth: a real date, not in the future, not over 110 years ago. */
export function isPlausibleIso(iso: string | null, today: Date = new Date()): iso is string {
  if (!iso) return false;
  const age = ageFromIso(iso, today);
  return age >= 0 && age <= 110;
}

export const isUnder18 = (iso: string, today: Date = new Date()): boolean => ageFromIso(iso, today) < 18;
export const isUnder13 = (iso: string, today: Date = new Date()): boolean => ageFromIso(iso, today) < 13;

export const looksLikeEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
