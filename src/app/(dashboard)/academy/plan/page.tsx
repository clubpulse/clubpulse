import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { getAcademy } from '@/lib/academy/service';
import { PlanForm } from '@/components/academy/PlanForm';
import { PlanVerification } from '@/components/academy/PlanVerification';
import { CoachIqAssign, CoachPlanBuilder, PlansToVerify } from '@/components/academy/CoachPlanTools';
import { linkedPlayerIds, reviewQueue } from '@/lib/academy/plan-verify';
import { listCoachDesk } from '@/lib/academy/refine';

export const metadata: Metadata = { title: 'Practice plan | Academy' };

const TEAL = '#2DD4BF';
const SYNE = "var(--font-syne), 'Barlow Condensed', sans-serif";
const panel = { background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: 16 } as const;
const eyebrow = { margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' } as const;
const h2 = { margin: 0, fontFamily: SYNE, fontWeight: 800, fontSize: 20, letterSpacing: '-0.01em' } as const;

type Day = { day: number; title: string; minutes: number; activity: string; lessonId?: string | null; lessonTitle?: string | null };

// One day of a plan: a Teal day badge and duration, what to do, and the lesson that goes with it.
function DayCards({ days }: { days: Day[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {days.map((d) => (
        <article key={d.day} style={{ ...panel, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ padding: '4px 10px', borderRadius: 999, background: 'rgba(45,212,191,0.16)', color: TEAL, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em' }}>DAY {d.day}</span>
            <span style={{ padding: '4px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.08)', color: TEAL, fontSize: 12, fontWeight: 700 }}>{d.minutes} min</span>
          </div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{d.title}</h3>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: 'rgba(255,255,255,0.82)' }}>{d.activity}</p>
          {d.lessonId && (
            <Link href={`/academy/lessons/${d.lessonId}`} style={{ color: TEAL, fontSize: 14, fontWeight: 700, textDecoration: 'none', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>
              Lesson: {d.lessonTitle}
            </Link>
          )}
        </article>
      ))}
    </div>
  );
}

async function loadCoachTools(coachId: string) {
  const desk = await listCoachDesk(coachId);
  if (!desk.ok) return null;
  const linked = new Set(await linkedPlayerIds(coachId, desk.players.map((p) => p.id)));
  const queue = await reviewQueue(coachId);
  return { players: desk.players.filter((p) => linked.has(p.id)), squads: desk.squads, reviews: queue.ok ? queue.items : [] };
}

export default async function AcademyPlanPage({ searchParams }: { searchParams: Promise<{ focus?: string | string[] }> }) {
  const { focus } = await searchParams;
  // A Cricket IQ drill can open this page with its focus filled in
  const initialFocus = (typeof focus === 'string' ? focus : '').trim().replace(/\s+/g, ' ').slice(0, 200);
  const user = await requireUser();
  const a = await getAcademy(user.id);
  // A coach also gets the plan builder and the plans waiting for them
  const coachTools = a.coach ? await loadCoachTools(user.id) : null;
  const coachPlan = a.assignments.filter((item) => item.kind === 'plan' && item.plan).slice(0, 1);
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Inside the phone app the Academy hub above already has the tab and its segments */}
      <Link href="/academy" className="app-arrow-link app-hide-in-app" style={{ margin: 0, color: '#fff' }}>← Academy</Link>
      <header style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <h1 style={{ margin: 0, fontFamily: SYNE, fontWeight: 800, fontSize: 28, letterSpacing: '-0.02em' }}>Your practice plan</h1>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: 'rgba(255,255,255,0.78)' }}>A one-week plan built from your latest marks, your trend and what you tell us.</p>
      </header>

      {(a.fix || a.trend) && (
        <section aria-label="Focus and trend" style={{ ...panel, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {a.fix && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <p style={eyebrow}>Work on next</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 17 }}>{a.fix.label}</strong>
                <span style={{ padding: '4px 10px', borderRadius: 999, background: 'rgba(45,212,191,0.16)', color: TEAL, fontSize: 13, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{a.fix.score}</span>
              </div>
              <Link href={`/academy/lessons/${a.fix.lessonId}`} style={{ color: TEAL, fontSize: 14, fontWeight: 700, textDecoration: 'none', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>{a.fix.lessonTitle}</Link>
            </div>
          )}
          {a.fix && a.trend && <hr style={{ border: 0, borderTop: '1px solid rgba(255,255,255,0.12)', margin: 0 }} />}
          {a.trend && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <p style={eyebrow}>Last five clips</p>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: 'rgba(255,255,255,0.86)' }}>{a.trend}</p>
            </div>
          )}
        </section>
      )}

      {coachTools && (
        <>
          <PlansToVerify items={coachTools.reviews} />
          <CoachPlanBuilder players={coachTools.players} squads={coachTools.squads} />
          <CoachIqAssign players={coachTools.players} />
        </>
      )}

      <PlanForm left={a.plansLeftThisWeek} initialFocus={initialFocus} />

      {coachPlan.map((item) => (
        <section key={item.id} aria-label="From your coach" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <p style={eyebrow}>From your coach</p>
            <h2 style={h2}>{item.title}</h2>
            <p style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.5, color: 'rgba(255,255,255,0.78)' }}>{item.plan?.summary}</p>
          </div>
          <DayCards days={item.plan?.days ?? []} />
        </section>
      ))}

      {a.plan && (
        <section aria-label="Your week" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <p style={eyebrow}>This week</p>
            <h2 style={h2}>{a.plan.focus}</h2>
            <p style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.5, color: 'rgba(255,255,255,0.78)' }}>{a.plan.summary}</p>
          </div>
          <PlanVerification
            planId={a.plan.verification.id}
            status={a.plan.verification.status}
            coachName={a.plan.verification.coachName}
            verifiedAt={a.plan.verification.verifiedAt}
            coachNotes={a.plan.verification.coachNotes}
            madeByCoach={a.plan.verification.madeByCoach}
            fromAi={a.plan.fromCoachAi}
            coaches={a.linkedCoaches}
          />
          <DayCards days={a.plan.days} />
          {a.plan.gameNote && <p style={{ ...panel, margin: 0, fontSize: 14, lineHeight: 1.5 }}>{a.plan.gameNote}</p>}
          <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.65)' }}>{a.plan.fromCoachAi ? 'Written with your latest marks and the Academy lessons.' : 'Built from your latest marks and the Academy lessons.'}</p>
        </section>
      )}

      <p style={{ margin: '4px 0 0', fontSize: 12, lineHeight: 1.5, color: 'rgba(255,255,255,0.6)' }}>General cricket practice, not medical advice. Use a soft ball unless you are in a supervised net.</p>
    </div>
  );
}
