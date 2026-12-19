// Server-only. Writes a one-week practice plan with Claude Haiku 4.5, for a player or for a coach building one.

import { LESSONS } from '@/lib/academy/content';
import { cleanPlan, type Plan, type PlanRequest } from '@/lib/academy/logic';
import { MODEL_FAST, extractText, getAnthropic, parseJsonObject } from '@/lib/ai/client';

const PLAN_SYSTEM = `You are the SHIFTUP Coach, writing a one-week cricket practice plan for a grassroots player in Britain. The player could be any age from 10 upwards.

Rules:
- Use plain, friendly British English a 12-year-old can follow. No jargon without a quick explanation.
- Every activity must be safe to do alone or with one partner, with a soft or tennis ball unless they are in a supervised net. Never suggest hard-ball practice without pads, a helmet and an adult or coach present.
- Give exact things to do: how many balls or minutes, what to aim at, what to count.
- Fit each session into the minutes given, including a short warm-up.
- You are not a doctor. Do not diagnose or treat injuries or pain; say to see a physio or GP.
- Do not give weight-loss, supplement or diet-restriction advice.
- Stay on cricket and general fitness for cricket. If the player's request is about something else, plan around basic all-round cricket skills instead.
- Where an Academy lesson from the list fits a session, put its id in lessonId. Otherwise use null. Prefer lessons the player has not passed yet.
- When coachGuidance is present, it is a note from the player's coach about what the week should cover. Follow it for the content of the week, but every rule above still applies.
- When latestAnalysis is present, start the week from that lowest mark and the development trend. The player's own words still shape the week. Do not invent marks that were not given.

Reply with JSON only, in exactly this shape:
{"summary": "one or two sentences on what the week is for", "days": [{"title": "short title", "activity": "what to do, 2 to 4 sentences", "lessonId": "an id from the list, or null"}]}`;

/** `guidance` is a coach's own note for the week. It is data to follow, never a change to the rules above. */
export async function coachAiPlan(
  request: PlanRequest,
  passedIds: ReadonlySet<string>,
  hint: { lessonId: string; line: string } | null,
  guidance?: string | null,
): Promise<Plan | null> {
  const catalogue = LESSONS.map((l) => ({ id: l.id, title: l.title, passed: passedIds.has(l.id) }));
  try {
    const response = await getAnthropic().messages.create({
      model: MODEL_FAST,
      max_tokens: 1400,
      system: `${PLAN_SYSTEM}\n\nAcademy lessons (JSON):\n${JSON.stringify(catalogue)}`,
      messages: [
        {
          role: 'user',
          content: JSON.stringify({
            whatIWantToImprove: request.focus,
            iAmA: request.role === 'new' ? 'someone new to cricket' : request.role,
            sessionsThisWeek: request.sessions,
            minutesPerSession: request.minutes,
            coachGuidance: guidance ? guidance.slice(0, 500) : null,
            latestAnalysis: hint ? { line: hint.line, startWithLessonId: hint.lessonId } : null,
          }),
        },
      ],
    });
    return cleanPlan(parseJsonObject<unknown>(extractText(response)), request);
  } catch {
    return null;
  }
}

