import 'server-only';
import { AWIN_PUBLISHER_ID } from '@/lib/awin';
import {
  AWIN_PROMOTIONS_TTL_SECONDS,
  paginationOf,
  parseLivePromotions,
  promotionsFromPayload,
  type LiveAwinPromotion,
} from '@/lib/awin/promotions';

type Cache = { at: number; items: LiveAwinPromotion[] };

let cache: Cache | null = null;

export function awinPromotionsConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean((env.AWIN_API_TOKEN ?? '').trim() && (env.AWIN_PUBLISHER_ID ?? AWIN_PUBLISHER_ID).trim());
}

export function resetAwinPromotionsCache(): void {
  cache = null;
}

function publisherId(env: Record<string, string | undefined> = process.env): string {
  return (env.AWIN_PUBLISHER_ID ?? AWIN_PUBLISHER_ID).trim() || AWIN_PUBLISHER_ID;
}

async function fetchPage(page: number, token: string, publisher: string): Promise<unknown> {
  const res = await fetch(`https://api.awin.com/publisher/${publisher}/promotions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filters: { membership: 'joined', status: 'active' },
      pagination: { page, pageSize: 100 },
    }),
    cache: 'force-cache',
    next: { revalidate: AWIN_PROMOTIONS_TTL_SECONDS },
  });
  if (!res.ok) throw new Error(`Awin promotions ${res.status}`);
  return res.json();
}

/** Joined, active promotions, cached for 15 minutes so the Offers tab stays inside Awin rate limits. */
export async function fetchLiveAwinPromotions(now: Date = new Date()): Promise<LiveAwinPromotion[]> {
  const token = (process.env.AWIN_API_TOKEN ?? '').trim();
  if (!token) return [];
  if (cache && now.getTime() - cache.at < AWIN_PROMOTIONS_TTL_SECONDS * 1000) return cache.items;

  const publisher = publisherId();
  try {
    const collected: unknown[] = [];
    let page = 1;
    for (let i = 0; i < 10; i++) {
      const payload = await fetchPage(page, token, publisher);
      const chunk = promotionsFromPayload(payload);
      collected.push(...chunk);
      const meta = paginationOf(payload);
      if (chunk.length < 100) break;
      if (meta.total !== null && collected.length >= meta.total) break;
      page += 1;
    }
    const items = parseLivePromotions(collected, now);
    cache = { at: now.getTime(), items };
    return items;
  } catch {
    return cache?.items ?? [];
  }
}
