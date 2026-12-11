// GET /api/club/points → the caller's club Points Table. Juniors are not listed, and a junior caller sees none.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { unauthorized } from '@/lib/utils/http';
import { pointsTable } from '@/lib/club/home';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const table = await pointsTable(user.id);
  if (!table.ok) return NextResponse.json({ clubName: null, rows: [], reason: table.reason }, { status: table.reason === 'error' ? 500 : 200 });
  return NextResponse.json({ clubName: table.clubName, rows: table.rows, reason: null });
}
