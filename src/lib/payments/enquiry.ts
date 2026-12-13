// Pure checks for the "Register club interest" form on the pricing page.
export type ClubEnquiry = { club_name: string; contact_name: string; role: string; email: string; phone: string; club_size: string };
export type EnquiryCheck = { ok: true; value: ClubEnquiry } | { ok: false; error: string; silent?: boolean };

const cut = (v: unknown, max: number) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);

export function parseClubEnquiry(body: unknown): EnquiryCheck {
  const o = (body ?? {}) as Record<string, unknown>;
  // A hidden field real people never fill in: quietly accept and drop bot posts.
  if (cut(o.website, 100)) return { ok: false, error: '', silent: true };
  const value: ClubEnquiry = { club_name: cut(o.club_name, 120), contact_name: cut(o.contact_name, 100), role: cut(o.role, 80), email: cut(o.email, 200).toLowerCase(), phone: cut(o.phone, 40), club_size: cut(o.club_size, 60) };
  if (!value.club_name) return { ok: false, error: 'Enter your club name.' };
  if (!value.contact_name) return { ok: false, error: 'Enter a contact name.' };
  if (!value.role) return { ok: false, error: 'Enter your role at the club.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.email)) return { ok: false, error: 'Enter a valid email address.' };
  if (!value.phone || value.phone.replace(/\D/g, '').length < 7) return { ok: false, error: 'Enter a phone number.' };
  if (!value.club_size) return { ok: false, error: 'Choose the approximate club size.' };
  return { ok: true, value };
}
