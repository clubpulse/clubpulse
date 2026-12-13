// POST /api/checkout { kind, ... } -> { url }
// Starts a Square UK checkout. The price is worked out on the server from the plan, the coach's sheet or the
// session, the buyer's verified club membership, the promo code and their Scores. Never from the request.

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { startCheckout, type CheckoutRequest } from '@/lib/payments/checkout';

const common = { promoCode: z.string().max(40).nullish(), scores: z.number().int().min(0).max(10_000_000).optional() };
const schema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('plan'), role: z.enum(['player', 'coach', 'parent']), plan: z.string().max(20), ...common }),
  z.object({ kind: z.literal('analysis_review'), coachId: z.string().uuid(), ...common }),
  z.object({ kind: z.literal('one_to_one'), coachId: z.string().uuid(), ...common }),
  z.object({ kind: z.literal('small_group'), sessionId: z.string().uuid(), ...common }),
]);

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail('Check the details and try again.', 400);
  const res = await startCheckout(user.id, user.email ?? null, parsed.data as CheckoutRequest);
  if (!res.ok) return fail(res.error, res.status);
  return NextResponse.json({ url: res.url, total_pence: res.breakdown.totalPence, breakdown: res.breakdown });
}
