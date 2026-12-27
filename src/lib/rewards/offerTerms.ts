// Live Awin offer terms: trim, strip raw HTML, and never invent advertiser copy.
// Pure, so the offers API, web, Expo and tests share one rule.

export const OFFER_TERMS_FALLBACK =
  'Standard retailer terms apply. Valid on eligible items at checkout; cannot be combined with other codes unless stated.';

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (full, raw: string) => {
    const key = raw.toLowerCase();
    if (key[0] === '#') {
      const code = key[1] === 'x' ? Number.parseInt(key.slice(2), 16) : Number.parseInt(key.slice(1), 10);
      if (!Number.isFinite(code) || code <= 0) return full;
      try {
        return String.fromCodePoint(code);
      } catch {
        return full;
      }
    }
    return NAMED_ENTITIES[key] ?? full;
  });
}

/** Trim and strip HTML from an Awin `terms` value. Empty or missing input stays null. */
export function cleanOfferTerms(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let text = raw.replace(/\r\n?/g, '\n').trim();
  if (!text) return null;
  text = decodeEntities(text);
  text = text.replace(/<\s*br\s*\/?\s*>/gi, '\n');
  text = text.replace(/<\/\s*(p|div|li|h[1-6]|tr)\s*>/gi, '\n');
  text = text.replace(/<\s*li\b[^>]*>/gi, '\n');
  text = text.replace(/<\/?[A-Za-z][A-Za-z0-9:-]*(?:\s[^>]*)?>/g, '');
  text = decodeEntities(text);
  text = text.replace(/\u00a0/g, ' ');
  text = text.replace(/[ \t]+\n/g, '\n');
  text = text.replace(/\n[ \t]+/g, '\n');
  text = text.replace(/[ \t]{2,}/g, ' ');
  text = text.replace(/\n{3,}/g, '\n\n');
  text = text.trim();
  return text || null;
}

/** Sheet copy: advertiser terms when Awin returned them, otherwise the standard fallback. */
export function offerTermsDisplay(terms: string | null | undefined): string {
  return cleanOfferTerms(terms) ?? OFFER_TERMS_FALLBACK;
}
