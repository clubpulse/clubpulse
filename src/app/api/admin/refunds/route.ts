// POST /api/admin/refunds -> try every Square refund that was charged and did not finish.
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { isStaffAdmin } from '@/lib/auth/admin';
import { fail, unauthorized } from '@/lib/utils/http';
import { retryOutstandingRefunds } from '@/lib/payments/fulfil';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!(await isStaffAdmin(user.id))) return fail('Forbidden', 403);
  const result = await retryOutstandingRefunds();
  if (result.stillFailing > 0) return fail(`${result.stillFailing} refunds still need a retry.`, 502);
  return NextResponse.json(result);
}
