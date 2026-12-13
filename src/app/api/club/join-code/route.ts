// POST /api/club/join-code { clubId } -> { code, inviteLink }   (club admin only)
// Makes a fresh join code. The old code stops working at once. The invite link token is created once and kept.
import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { isClubAdmin } from '@/lib/auth/admin';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(randomBytes(8), (b) => ALPHABET[b % ALPHABET.length]).join('');

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const clubId = ((await readJson(req)) as { clubId?: unknown } | null)?.clubId;
  if (typeof clubId !== 'string') return fail('Choose a club.', 400);
  if (!(await isClubAdmin(user.id, clubId))) return fail('Forbidden', 403);
  const admin = createAdminClient();
  const { data: club } = await admin.from('clubs').select('invite_token').eq('id', clubId).maybeSingle();
  const token = club?.invite_token ?? randomBytes(18).toString('base64url');
  const code = newCode();
  const { error } = await admin.from('clubs').update({ join_code: code, invite_token: token, join_code_rotated_at: new Date().toISOString() }).eq('id', clubId);
  if (error) return fail('Could not make a new code.', 500);
  const site = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://shiftup.club').replace(/\/$/, '');
  return NextResponse.json({ code, inviteLink: `${site}/join/${token}` });
}
