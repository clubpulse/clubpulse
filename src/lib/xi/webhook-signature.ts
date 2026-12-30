// Pure. Verifies The XI webhook signature: `X-XI-Signature: sha256=<hex HMAC-SHA256 of the raw body>`.
// Kept out of the route file because a Next route module may export only HTTP handlers.
import { createHmac, timingSafeEqual } from 'node:crypto';

export function signatureMatches(raw: string, header: string | null, secret: string): boolean {
  const m = /^sha256=([0-9a-f]{64})$/i.exec((header ?? '').trim());
  if (!m) return false;
  const expected = createHmac('sha256', secret).update(raw).digest();
  const given = Buffer.from(m[1], 'hex');
  return given.length === expected.length && timingSafeEqual(given, expected);
}
