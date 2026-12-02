// The first name for a greeting. Initials (like "IS") are never a name, so they give nothing and the greeting drops the name.

export function firstNameOf(fullName: string | null | undefined): string | null {
  const first = (fullName ?? '').trim().split(/\s+/)[0] ?? '';
  if (first.length < 2) return null;
  // One to three capitals on their own are initials, not a name
  if (first.length <= 3 && first === first.toUpperCase() && /^[A-Z]+$/.test(first)) return null;
  return first;
}
