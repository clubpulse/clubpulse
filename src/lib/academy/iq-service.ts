// Server-only. Cricket IQ progress and coach assignments. Writes go through the service role, after the same checks the
// database policies make (20261220000001_academy_cricket_iq.sql): a player writes only their own rows, and a coach may
// only assign to a player who passes public.is_linked_coach.

import { createAdminClient } from '@/lib/supabase/admin';
import { ukToday } from '@/lib/utils/uk-date';
import { biteById, featuredBite, isBiteId, markCheck, IQ_TOTAL } from '@/lib/academy/cricket-iq';
import { isCoach, readRows } from '@/lib/academy/refine';
import { isLinked } from '@/lib/academy/plan-verify';
import { awardV1, ref as v1ref } from '@/lib/scores/v1';

type Failure = { ok: false; error: string; status: number };

export type IqAssignment = { id: string; biteId: string; note: string | null; coachName: string; createdAt: string; completedAt: string | null };
export type IqState = {
  /** Bites the player has finished. */
  completed: string[];
  /** Of those, the ones whose ten-second check was right. */
  correct: string[];
  featuredId: string;
  /** Bites a coach has set that are not done yet. */
  assignments: IqAssignment[];
  total: number;
};

type ProgressRow = { bite_id: string; check_correct: boolean };
type AssignmentRow = { id: string; coach_id: string; bite_id: string; note: string | null; created_at: string; completed_at: string | null };

export async function loadIqCompleted(userId: string): Promise<string[]> {
  const rows = await readRows<ProgressRow>(createAdminClient().from('academy_iq_progress').select('bite_id, check_correct').eq('user_id', userId));
  return rows.map((r) => r.bite_id).filter(isBiteId);
}

export async function getIq(userId: string, today: string = ukToday()): Promise<IqState> {
  const admin = createAdminClient();
  const [progress, assigned] = await Promise.all([
    readRows<ProgressRow>(admin.from('academy_iq_progress').select('bite_id, check_correct').eq('user_id', userId)),
    readRows<AssignmentRow>(admin.from('academy_iq_assignments').select('id, coach_id, bite_id, note, created_at, completed_at').eq('player_id', userId).is('completed_at', null).order('created_at', { ascending: false }).limit(20)),
  ]);
  const open = assigned.filter((a) => !a.completed_at && isBiteId(a.bite_id));
  const names = new Map<string, string>();
  if (open.length) {
    const profiles = await readRows<{ id: string; full_name: string | null; display_name: string | null }>(
      admin.from('profiles').select('id, full_name, display_name').in('id', [...new Set(open.map((a) => a.coach_id))]),
    );
    for (const p of profiles) names.set(p.id, (p.display_name || p.full_name || 'Your coach').trim());
  }
  const done = progress.filter((p) => isBiteId(p.bite_id));
  return {
    completed: done.map((p) => p.bite_id),
    correct: done.filter((p) => p.check_correct).map((p) => p.bite_id),
    featuredId: featuredBite(today).id,
    assignments: open.map((a) => ({ id: a.id, biteId: a.bite_id, note: a.note, coachName: names.get(a.coach_id) ?? 'Your coach', createdAt: a.created_at, completedAt: null })),
    total: IQ_TOTAL,
  };
}

/** Marks a bite done and saves how the ten-second check went. A first finish keeps its date; a right answer is never taken back. */
export async function completeBite(
  userId: string,
  biteId: unknown,
  answer: unknown,
): Promise<{ ok: true; correct: boolean; explanation: string; correctIndex: number } | Failure> {
  const bite = isBiteId(biteId) ? biteById(biteId) : undefined;
  if (!bite) return { ok: false, error: 'Bite not found.', status: 404 };
  const correct = markCheck(bite, answer);
  if (correct === null) return { ok: false, error: 'Pick an answer.', status: 400 };
  const admin = createAdminClient();
  const before = await readRows<{ check_correct: boolean }>(admin.from('academy_iq_progress').select('check_correct').eq('user_id', userId).eq('bite_id', bite.id));
  const now = new Date().toISOString();
  const { error } = before.length
    ? await admin.from('academy_iq_progress').update({ check_correct: before[0].check_correct || correct }).eq('user_id', userId).eq('bite_id', bite.id)
    : await admin.from('academy_iq_progress').insert({ user_id: userId, bite_id: bite.id, completed_at: now, check_correct: correct });
  if (error) return { ok: false, error: /does not exist|schema cache/i.test(error.message ?? '') ? 'Cricket IQ is not switched on yet.' : 'Could not save that. Please try again.', status: 500 };
  // A bite a coach set is done when the player finishes it
  await admin.from('academy_iq_assignments').update({ completed_at: now }).eq('player_id', userId).eq('bite_id', bite.id).is('completed_at', null);
  return { ok: true, correct, explanation: bite.check.explanation, correctIndex: bite.check.correctIndex };
}

/** A linked coach sets a bite for a player, with an optional short note. */
export async function assignBite(coachId: string, playerId: unknown, biteId: unknown, note: unknown): Promise<{ ok: true } | Failure> {
  const admin = createAdminClient();
  if (!(await isCoach(admin, coachId))) return { ok: false, error: 'Only a coach can do this.', status: 403 };
  if (typeof playerId !== 'string' || !playerId) return { ok: false, error: 'Pick a player.', status: 400 };
  if (!isBiteId(biteId)) return { ok: false, error: 'Pick a Cricket IQ bite.', status: 400 };
  if (!(await isLinked(admin, coachId, playerId))) return { ok: false, error: 'You can only assign to a player you coach.', status: 403 };
  const clean = typeof note === 'string' ? note.trim().replace(/\s+/g, ' ').slice(0, 200) : '';
  const { data, error } = await admin.from('academy_iq_assignments').insert({ coach_id: coachId, player_id: playerId, bite_id: biteId, note: clean || null }).select('id');
  if (error) {
    if (error.code === '23505') return { ok: false, error: 'You have already set that bite for this player.', status: 409 };
    return { ok: false, error: /does not exist|schema cache/i.test(error.message ?? '') ? 'Cricket IQ is not switched on yet.' : 'Could not assign that bite. Please try again.', status: 500 };
  }
  const assignmentId = (data as Array<{ id: string }> | null)?.[0]?.id;
  if (assignmentId) await awardV1(coachId, 'v1_coach_drill', v1ref.drill(assignmentId));
  return { ok: true };
}
