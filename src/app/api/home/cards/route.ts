// GET /api/home/cards?role=player|coach|parent|admin&child=<id>
// The four launch Home cards for the signed-in person (the same ones the website shows). The loaders read with the
// server's admin client, so the app only ever receives the finished card text, never a key or another person's rows.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { refuseIfLocked } from '@/lib/account/lock';
import { getHomeCards, getParentChildren, type HomeRole } from '@/lib/home/cards';
import { fail, unauthorized } from '@/lib/utils/http';

const ROLES: HomeRole[] = ['player', 'coach', 'parent', 'admin'];

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const role = req.nextUrl.searchParams.get('role') ?? 'player';
  if (!ROLES.includes(role as HomeRole)) return fail('Unknown role.', 400);
  const child = req.nextUrl.searchParams.get('child');

  const cards = await getHomeCards(role as HomeRole, user.id, { child: child && /^[0-9a-f-]{36}$/i.test(child) ? child : null });
  // A parent also gets their children, for the switcher at the top of Home
  const children = role === 'parent' ? await getParentChildren(user.id) : undefined;
  return NextResponse.json(children ? { role, cards, children } : { role, cards });
}
