import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { getAcademy } from '@/lib/academy/service';
import { PlanForm } from '@/components/academy/PlanForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Practice plan | Academy' };

export default async function AcademyPlanPage() {
  const user = await requireUser();
  const a = await getAcademy(user.id);
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16 }}>
      <p><Link href="/academy">← Academy</Link></p>
      <h1>Your practice plan</h1>
      <p>A one-week plan built from your latest technique marks, your Development trend, and what you type below. It is general cricket practice, not medical advice. Use a soft ball unless you are in a supervised net.</p>
      {a.fix && <p>Latest mark to work on: <strong>{a.fix.label}</strong> ({a.fix.score}). <Link href={`/academy/lessons/${a.fix.lessonId}`}>{a.fix.lessonTitle}</Link></p>}
      {a.trend && <p>{a.trend}</p>}
      <PlanForm left={a.plansLeftThisWeek} />
      {a.assignments.filter((item) => item.kind === 'plan' && item.plan).slice(0, 1).map((item) => (
        <section key={item.id} style={{ marginTop: 24, padding: 16, borderRadius: 16, border: '1px solid rgba(239,200,74,0.35)' }}>
          <h2>From your coach · {item.title}</h2>
          <p>{item.plan?.summary}</p>
          <ol>
            {item.plan?.days.map((d) => (
              <li key={d.day} style={{ marginBottom: 10 }}>
                <strong>{d.title}</strong> · {d.minutes} min
                <div>{d.activity}</div>
                {d.lessonId && <Link href={`/academy/lessons/${d.lessonId}`}>Lesson: {d.lessonTitle}</Link>}
              </li>
            ))}
          </ol>
        </section>
      ))}
      {a.plan && (
        <section style={{ marginTop: 24 }}>
          <h2>{a.plan.focus}</h2>
          <p>{a.plan.summary}</p>
          <ol>
            {a.plan.days.map((d) => (
              <li key={d.day} style={{ marginBottom: 10 }}>
                <strong>{d.title}</strong> · {d.minutes} min
                <div>{d.activity}</div>
                {d.lessonId && <Link href={`/academy/lessons/${d.lessonId}`}>Lesson: {d.lessonTitle}</Link>}
              </li>
            ))}
          </ol>
          {a.plan.gameNote && <p>{a.plan.gameNote}</p>}
          <p style={{ fontSize: 13, opacity: 0.8 }}>{a.plan.fromCoachAi ? 'Written with your latest marks and the Academy lessons.' : 'Built from your latest marks and the Academy lessons.'}</p>
        </section>
      )}
    </div>
  );
}
