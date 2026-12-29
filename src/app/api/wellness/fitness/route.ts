// GET /api/wellness/fitness → age groups for Fitness basics, and the caller's group when their date of birth is known.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { ageOn } from '@/lib/community/age';
import { FITNESS_NEEDS_QUALIFIED_COACH_REVIEW, bandForAge, bandsFor } from '@/lib/wellness/fitness';
import { unauthorized } from '@/lib/utils/http';
import { refuseIfLocked } from '@/lib/account/lock';
import { refuseIfWellnessDenied, wellnessSubjectFor } from '@/lib/wellness/eligibility-server';
import { WELLNESS_MESSAGES } from '@/lib/wellness/eligibility';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  { const denied = await refuseIfWellnessDenied(user.id, 'fitness_bands'); if (denied) return denied; }
  const subject = await wellnessSubjectFor(user.id);
  const { data } = await createAdminClient().from('profiles').select('date_of_birth').eq('id', user.id).maybeSingle();
  const age = ageOn((data?.date_of_birth as string | null) ?? null);
  // A junior receives their own age group only. A junior with no known age gets nothing rather than a guess.
  const bands = bandsFor({ junior: subject.junior, age: subject.junior ? subject.age ?? age : age });
  if (bands === null) return NextResponse.json({ error: WELLNESS_MESSAGES.age_unknown, reason: 'age_unknown', wellness: true }, { status: 403 });
  return NextResponse.json({
    review: FITNESS_NEEDS_QUALIFIED_COACH_REVIEW,
    suggested: ((): string | null => { const g = bandForAge(age); return g && bands.some((b) => b.key === g) ? g : bands[0]?.key ?? null; })(),
    bands,
  });
}
