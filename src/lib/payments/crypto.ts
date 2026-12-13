// AES-256-GCM for coach bank details. The key is COACH_PAYOUT_ENC_KEY: 32 bytes as 64 hex characters.
// Server only. A stored value is "iv.tag.cipher" in base64.

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

function key(): Buffer {
  const hex = process.env.COACH_PAYOUT_ENC_KEY ?? '';
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) throw new Error('COACH_PAYOUT_ENC_KEY is missing or not 64 hex characters');
  return Buffer.from(hex, 'hex');
}
export const encryptionConfigured = (): boolean => /^[0-9a-fA-F]{64}$/.test(process.env.COACH_PAYOUT_ENC_KEY ?? '');

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString('base64')).join('.');
}
export function decrypt(stored: string): string {
  const [iv, tag, enc] = stored.split('.').map((p) => Buffer.from(p, 'base64'));
  const d = createDecipheriv('aes-256-gcm', key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
}

export type BankInput = { holder: string; sortCode: string; accountNumber: string };
export type BankCheck = { ok: true; holder: string; sortCode: string; accountNumber: string } | { ok: false; error: string };
export function parseBank(i: unknown): BankCheck {
  const o = (i ?? {}) as Record<string, unknown>;
  const holder = String(o.holder ?? '').trim();
  const sortCode = String(o.sortCode ?? '').replace(/[\s-]/g, '');
  const accountNumber = String(o.accountNumber ?? '').replace(/\s/g, '');
  if (holder.length < 2 || holder.length > 80) return { ok: false, error: 'Enter the account holder name.' };
  if (!/^\d{6}$/.test(sortCode)) return { ok: false, error: 'A sort code is 6 digits.' };
  if (!/^\d{8}$/.test(accountNumber)) return { ok: false, error: 'An account number is 8 digits.' };
  return { ok: true, holder, sortCode, accountNumber };
}
export const maskSortCode = (sc: string): string => `**-**-${sc.slice(4)}`;
export const maskAccount = (n: string): string => `****${n.slice(-4)}`;
