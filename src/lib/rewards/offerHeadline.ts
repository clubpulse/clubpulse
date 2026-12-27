// Compact Offers tiles pull one headline discount from the live title (then description).
// Web and the Expo app both import this helper so the two grids stay identical.

export type OfferHeadlineKind = 'voucher' | 'deal';

export type OfferHeadlineInput = {
  title: string;
  description?: string | null;
  kind?: OfferHeadlineKind | null;
};

export type OfferHeadline = {
  headline: string;
  subtitle: string;
};

type Match = { headline: string; matched: string };

function trimNum(raw: string): string {
  const n = Number(raw);
  if (!Number.isFinite(n)) return raw;
  return Number.isInteger(n) ? String(n) : String(n);
}

function findDiscount(text: string): Match | null {
  const upToPct = text.match(/\bup\s+to\s+(\d+(?:\.\d+)?)\s*%/i);
  if (upToPct) return { headline: `UP TO ${trimNum(upToPct[1])}%`, matched: upToPct[0] };

  const upToGbp = text.match(/\bup\s+to\s+£\s*(\d+(?:\.\d+)?)/i);
  if (upToGbp) return { headline: `UP TO £${trimNum(upToGbp[1])}`, matched: upToGbp[0] };

  const gbpOff = text.match(/(?:(?:save|get)\s+)?£\s*(\d+(?:\.\d+)?)\s*(?:off|discount)\b/i);
  if (gbpOff) return { headline: `£${trimNum(gbpOff[1])} OFF`, matched: gbpOff[0] };

  const saveGbp = text.match(/\b(?:save|get)\s+£\s*(\d+(?:\.\d+)?)/i);
  if (saveGbp) return { headline: `£${trimNum(saveGbp[1])} OFF`, matched: saveGbp[0] };

  const pct = text.match(/\b(\d+(?:\.\d+)?)\s*%(?:\s*(?:off|discount))?/i);
  if (pct) return { headline: `${trimNum(pct[1])}% OFF`, matched: pct[0] };

  return null;
}

function cleanRemainder(text: string, matched: string): string {
  let rest = text.replace(matched, ' ');
  rest = rest.replace(/\b(?:off|save|get|discount|extra)\b/gi, ' ');
  rest = rest.replace(/^[\s\-–—:,.|/]+|[\s\-–—:,.|/]+$/g, '');
  rest = rest.replace(/\s+/g, ' ').trim();
  rest = rest.replace(/^(?:on|for)\s+/i, '');
  return rest;
}

function fallbackHeadline(kind?: OfferHeadlineKind | null): string {
  return kind === 'deal' ? 'DEAL' : 'OFFER';
}

/** Big tile headline plus the quiet remainder of the offer title. */
export function extractOfferHeadline(offer: OfferHeadlineInput): OfferHeadline {
  const title = (offer.title ?? '').trim();
  const description = (offer.description ?? '').trim();

  const fromTitle = title ? findDiscount(title) : null;
  if (fromTitle) {
    const fromTitleRest = cleanRemainder(title, fromTitle.matched);
    const fromDescRest = description && description !== title ? cleanRemainder(description, fromTitle.matched) : '';
    return { headline: fromTitle.headline, subtitle: fromTitleRest || fromDescRest };
  }

  if (description && description !== title) {
    const fromDesc = findDiscount(description);
    if (fromDesc) return { headline: fromDesc.headline, subtitle: title };
  }

  return { headline: fallbackHeadline(offer.kind), subtitle: title };
}

/** Short expiry line for the Unlock & Shop sheet. */
export function formatOfferExpiry(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `Ends ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
}
