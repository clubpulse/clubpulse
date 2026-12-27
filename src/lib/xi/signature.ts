import { createHmac, timingSafeEqual } from 'node:crypto';

/** Moved out of the webhook route file: Next.js route modules may only export route handlers and config. Behaviour unchanged. */
export function signatureMatches(raw: string, header: string | null, secret: string): boolean {
  const m = /^sha256=([0-9a-f]{64})$/i.exec((header ?? '').trim());
  if (!m) return false;
  const expected = createHmac('sha256', secret).update(raw).digest();
  const given = Buffer.from(m[1], 'hex');
  return given.length === expected.length && timingSafeEqual(given, expected);
}
