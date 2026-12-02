// GET /api/account/lock → whether the caller's account is locked (an under-18 with no consenting parent).
// With UNDER_18_LOCK_ENABLED off this always says "not locked" and runs no query. It is the one account route that does
// not refuse a locked person: the app needs it to know what to show.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor, underEighteenLockEnabled, SHIFTUP_SAFEGUARDING, type LockState } from '@/lib/account/lock';
import { unauthorized } from '@/lib/utils/http';

const OPEN: LockState = { locked: false, reason: null, junior: false, message: null };

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!underEighteenLockEnabled()) return NextResponse.json(OPEN);

  try {
    const state = await accountLockFor(createAdminClient(), user.id);
    // A missing date of birth is a prompt, not a lock: the app treats it as open
    return NextResponse.json(state.locked ? { ...state, safeguarding: SHIFTUP_SAFEGUARDING } : { ...state, locked: false });
  } catch {
    // If the lock cannot be worked out, do not lock an adult out of their account by mistake
    return NextResponse.json(OPEN);
  }
}
