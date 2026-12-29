// GET /api/wellness/fitness → age groups for Fitness basics, and the caller's group when their date of birth is known.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { ageOn } from '@/lib/community/age';
import { FITNESS, FITNESS_NEEDS_QUALIFIED_COACH_REVIEW, bandForAge } from '@/lib/wellness/fitness';
import { unauthorized } from '@/lib/utils/http';
import { refuseIfLocked } from '@/lib/account/lock';
import { refuseIfWellnessDenied } from '@/lib/wellness/eligibility-server';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  { const denied = await refuseIfWellnessDenied(user.id, 'fitness_bands'); if (denied) return denied; }
  const { data } = await createAdminClient().from('profiles').select('date_of_birth').eq('id', user.id).maybeSingle();
  return NextResponse.json({
    review: FITNESS_NEEDS_QUALIFIED_COACH_REVIEW,
    suggested: bandForAge(ageOn((data?.date_of_birth as string | null) ?? null)),
    bands: FITNESS,
  });
}
