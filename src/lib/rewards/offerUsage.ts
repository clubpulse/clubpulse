// Classify how many times a live Awin offer can be used, from its title, description and terms.
// Pure, so the offers API, web, Expo and tests share one rule. Never invent a cap that the text does not state.

export type OfferUsageType = 'one_time' | 'repeatable';

export type OfferUsage = {
  usageType: OfferUsageType;
  maxUses: number | null;
  usageLabel: string;
};

export type OfferUsageInput = {
  title?: string | null;
  description?: string | null;
  terms?: string | null;
  usageType?: string | null;
  maxUses?: number | null;
  usageLabel?: string | null;
};

const ONE_TIME: OfferUsage = { usageType: 'one_time', maxUses: 1, usageLabel: 'One-time offer' };
const UNLIMITED: OfferUsage = { usageType: 'repeatable', maxUses: null, usageLabel: 'Unlimited uses' };

const ONE_TIME_PATTERNS: RegExp[] = [
  /\bfirst[- ]order\b/i,
  /\b1st[- ]order\b/i,
  /\bnew customers?\b/i,
  /\bsingle[- ]use\b/i,
  /\bone[- ]time\b/i,
  /\bonce per customer\b/i,
  /\bone per customer\b/i,
  /\b1 use per\b/i,
  /\blimit 1\b/i,
  /\bone use only\b/i,
];

const CAP_PATTERNS: RegExp[] = [
  /\bup to (\d+) (?:uses?|times|orders?)\b/i,
  /\bvalid for (\d+) (?:uses?|times|orders?)\b/i,
  /\bmax(?:imum)?(?: of)? (\d+) (?:uses?|times|orders?)\b/i,
  /\blimit(?:ed to)? (\d+)\b/i,
  /\b(\d+) (?:uses?|times)(?: per(?: customer)?)?\b/i,
  /\b(\d+) orders? per customer\b/i,
];

function haystack(input: OfferUsageInput): string {
  return [input.title, input.description, input.terms].map((part) => (part ?? '').trim()).filter(Boolean).join('\n');
}

function capped(n: number): OfferUsage {
  if (n <= 1) return ONE_TIME;
  return { usageType: 'repeatable', maxUses: n, usageLabel: `Up to ${n} uses` };
}

function extractCap(text: string): number | null {
  for (const pattern of CAP_PATTERNS) {
    const match = text.match(pattern);
    if (!match) continue;
    const n = Number(match[1]);
    if (Number.isInteger(n) && n > 0) return n;
  }
  return null;
}

/** Read Awin title, description and terms. One-time phrases win over a numeric cap. */
export function classifyOfferUsage(input: OfferUsageInput): OfferUsage {
  const text = haystack(input);
  if (!text) return UNLIMITED;
  if (ONE_TIME_PATTERNS.some((pattern) => pattern.test(text))) return ONE_TIME;
  const cap = extractCap(text);
  if (cap !== null) return capped(cap);
  return UNLIMITED;
}

function isUsageType(value: unknown): value is OfferUsageType {
  return value === 'one_time' || value === 'repeatable';
}

/** Prefer API fields when they are present; otherwise classify from the live Awin text. */
export function usageForOffer(offer: OfferUsageInput): OfferUsage {
  if (isUsageType(offer.usageType) && typeof offer.usageLabel === 'string' && offer.usageLabel.trim()) {
    const maxUses = offer.usageType === 'one_time' ? 1 : (typeof offer.maxUses === 'number' ? offer.maxUses : null);
    return { usageType: offer.usageType, maxUses, usageLabel: offer.usageLabel.trim() };
  }
  return classifyOfferUsage(offer);
}

export function isRedeemedOneTimeOffer(offer: OfferUsageInput & { unlocked?: boolean }): boolean {
  return !!offer.unlocked && usageForOffer(offer).usageType === 'one_time';
}

/** Active keeps locked offers and unlocked repeatable offers. Redeemed is unlocked one-time offers only. */
export function splitMemberOffers<T extends OfferUsageInput & { unlocked?: boolean }>(offers: T[]): { active: T[]; redeemed: T[] } {
  const active: T[] = [];
  const redeemed: T[] = [];
  for (const offer of offers) {
    if (isRedeemedOneTimeOffer(offer)) redeemed.push(offer);
    else active.push(offer);
  }
  return { active, redeemed };
}
