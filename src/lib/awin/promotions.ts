// Live Awin Publisher Promotions: parse, hide voucher codes until unlock, and build tracked shop links.
// Pure helpers so web, phone APIs and tests share one contract. The token never leaves the server fetcher.

import { classifyOfferUsage, type OfferUsageType } from '@/lib/rewards/offerUsage';
import { cleanOfferTerms } from '@/lib/rewards/offerTerms';

export const AWIN_PROMOTIONS_TTL_SECONDS = 900;
export const OFFER_UNLOCK_COST = 20;
export const OFFERS_EMPTY_NOTE = 'New partner offers are being approved — check back soon';

export type AwinPromotionKind = 'voucher' | 'deal';

export type LiveAwinPromotion = {
  promotionId: number;
  kind: AwinPromotionKind;
  advertiserId: number;
  advertiserName: string;
  title: string;
  description: string;
  terms: string | null;
  startDate: string | null;
  endDate: string | null;
  url: string | null;
  urlTracking: string;
  voucherCode: string | null;
};

export type MemberOfferView = {
  promotionId: number;
  kind: AwinPromotionKind;
  badge: 'Voucher code' | 'Partner deal';
  advertiserId: number;
  advertiserName: string;
  title: string;
  description: string;
  terms: string | null;
  endDate: string | null;
  hasVoucherCode: boolean;
  scoreCost: number;
  unlocked: boolean;
  usageType: OfferUsageType;
  maxUses: number | null;
  usageLabel: string;
  voucherCode?: string;
  shopUrl?: string;
};

type RawAdvertiser = { id?: unknown; name?: unknown; joined?: unknown };
type RawVoucher = { code?: unknown };
type RawPromotion = {
  promotionId?: unknown;
  type?: unknown;
  advertiser?: RawAdvertiser;
  title?: unknown;
  description?: unknown;
  terms?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  status?: unknown;
  url?: unknown;
  urlTracking?: unknown;
  voucher?: RawVoucher | null;
  regions?: unknown;
  countries?: unknown;
};

const UK = new Set(['GB', 'UK', 'GBR', 'UNITED KINGDOM']);

function asString(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

function asInt(v: unknown): number | null {
  if (typeof v === 'number' && Number.isInteger(v)) return v;
  if (typeof v === 'string' && /^\d+$/.test(v)) return Number(v);
  return null;
}

function regionList(raw: RawPromotion): string[] {
  const src = raw.regions ?? raw.countries;
  if (!Array.isArray(src)) return [];
  return src.map((x) => (typeof x === 'string' ? x : typeof x === 'object' && x && 'code' in x ? String((x as { code: unknown }).code) : '')).map((s) => s.trim().toUpperCase()).filter(Boolean);
}

function isUk(raw: RawPromotion): boolean {
  const regions = regionList(raw);
  if (regions.length === 0) return true;
  return regions.some((r) => UK.has(r));
}

function isLive(raw: RawPromotion, now: Date): boolean {
  const status = asString(raw.status).toLowerCase();
  if (status && status !== 'active') return false;
  if (raw.advertiser && raw.advertiser.joined === false) return false;
  const end = asString(raw.endDate);
  if (end) {
    const t = Date.parse(end);
    if (!Number.isNaN(t) && t < now.getTime()) return false;
  }
  return isUk(raw);
}

function kindOf(raw: RawPromotion, code: string | null): AwinPromotionKind {
  const type = asString(raw.type).toLowerCase();
  if (type === 'voucher' && code) return 'voucher';
  return 'deal';
}

/** Pull the promotions array out of the live Awin payload, whatever wrapper it uses. */
export function promotionsFromPayload(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  const o = payload as Record<string, unknown>;
  for (const key of ['data', 'promotions', 'results', 'items']) {
    if (Array.isArray(o[key])) return o[key] as unknown[];
  }
  return [];
}

export function paginationOf(payload: unknown): { page: number; pageSize: number; total: number | null } {
  if (!payload || typeof payload !== 'object') return { page: 1, pageSize: 100, total: null };
  const p = (payload as { pagination?: Record<string, unknown> }).pagination ?? (payload as Record<string, unknown>);
  const page = asInt(p.page) ?? 1;
  const pageSize = asInt(p.pageSize) ?? 100;
  const total = asInt(p.total) ?? asInt((payload as { total?: unknown }).total);
  return { page, pageSize, total };
}

/** Keep joined, active, UK promotions that have a tracked shop URL. Vouchers with a code come first. */
export function parseLivePromotions(payload: unknown, now: Date = new Date()): LiveAwinPromotion[] {
  const out: LiveAwinPromotion[] = [];
  for (const item of promotionsFromPayload(payload)) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as RawPromotion;
    if (!isLive(raw, now)) continue;
    const promotionId = asInt(raw.promotionId);
    const advertiserId = asInt(raw.advertiser?.id);
    const advertiserName = asString(raw.advertiser?.name);
    const title = asString(raw.title);
    const urlTracking = asString(raw.urlTracking);
    if (!promotionId || !advertiserId || !advertiserName || !title || !urlTracking) continue;
    try { new URL(urlTracking); } catch { continue; }
    const voucherCode = asString(raw.voucher?.code) || null;
    const kind = kindOf(raw, voucherCode);
    out.push({
      promotionId,
      kind,
      advertiserId,
      advertiserName,
      title,
      description: asString(raw.description) || title,
      terms: cleanOfferTerms(raw.terms),
      startDate: asString(raw.startDate) || null,
      endDate: asString(raw.endDate) || null,
      url: asString(raw.url) || null,
      urlTracking,
      voucherCode: kind === 'voucher' ? voucherCode : null,
    });
  }
  out.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'voucher' ? -1 : 1;
    return a.advertiserName.localeCompare(b.advertiserName) || a.title.localeCompare(b.title);
  });
  return out;
}

/** Append clickref with the URL API so existing query params stay intact. */
export function withClickref(urlTracking: string, userId: string, promotionId: number): string {
  const u = new URL(urlTracking);
  u.searchParams.set('clickref', `shiftup_${userId}_${promotionId}`);
  return u.toString();
}

export function badgeFor(kind: AwinPromotionKind): MemberOfferView['badge'] {
  return kind === 'voucher' ? 'Voucher code' : 'Partner deal';
}

/** Public card: never includes the voucher code or tracked URL until this member has unlocked it. */
export function toMemberOffer(
  promo: LiveAwinPromotion,
  userId: string,
  unlocked: { voucherCode: string | null; shopUrl: string | null } | null,
): MemberOfferView {
  const usage = classifyOfferUsage(promo);
  const view: MemberOfferView = {
    promotionId: promo.promotionId,
    kind: promo.kind,
    badge: badgeFor(promo.kind),
    advertiserId: promo.advertiserId,
    advertiserName: promo.advertiserName,
    title: promo.title,
    description: promo.description,
    terms: promo.terms,
    endDate: promo.endDate,
    hasVoucherCode: promo.kind === 'voucher' && !!promo.voucherCode,
    scoreCost: OFFER_UNLOCK_COST,
    unlocked: !!unlocked,
    usageType: usage.usageType,
    maxUses: usage.maxUses,
    usageLabel: usage.usageLabel,
  };
  if (!unlocked) return view;
  const code = unlocked.voucherCode || promo.voucherCode;
  const shopUrl = unlocked.shopUrl || withClickref(promo.urlTracking, userId, promo.promotionId);
  if (code) view.voucherCode = code;
  view.shopUrl = shopUrl;
  return view;
}

export function findLivePromotion(list: LiveAwinPromotion[], promotionId: number): LiveAwinPromotion | undefined {
  return list.find((p) => p.promotionId === promotionId);
}
