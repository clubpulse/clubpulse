import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { listVerifiedChildren, parentFitnessFor, parentRecoveryFor, parentRoutineFor } from '@/lib/parent/routine';
import { ParentRoutineBuilder } from '@/components/parent/ParentRoutineBuilder';
import { ParentRecoveryForm } from '@/components/parent/ParentRecoveryForm';
import { adultGuidanceLabel, buildUpColumn, ecbRowForAge } from '@/lib/academy-v1/rules';
import { W } from '@/lib/wellness/v1';
import { Note, PageTitle } from '@/components/app/blocks';
import { WellnessReportCard } from '@/components/wellness/WellnessReportCard';
import { createAdminClient } from '@/lib/supabase/admin';
import { lastDays } from '@/lib/wellness/trend';
import { ukToday } from '@/lib/utils/uk-date';

export const metadata: Metadata = { title: 'My Routine' };

export default async function ParentRoutinePage({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const user = await requireUser();
  const kids = await listVerifiedChildren(user.id);
  const { child: asked } = await searchParams;
  const selected = kids.find((k) => k.childId === asked) ?? kids[0] ?? null;

  return (
    <div style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <PageTitle>My Routine</PageTitle>
      <Note>Pre-match and pre-net checklists, recovery and workload, ECB under-18 bowling limits, and fitness by age band. Check-ins and mood stay private to your child.</Note>
      {kids.length === 0 && <Note>No linked juniors yet. <Link href="/parent/juniors/new">Add a junior</Link>.</Note>}
      {kids.length > 1 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {kids.map((k) => (
            <Link key={k.childId} href={`/parent/routine?child=${k.childId}`} style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', padding: '0 12px', border: '1px solid rgba(255,255,255,0.2)', color: selected?.childId === k.childId ? '#0A1024' : '#fff', background: selected?.childId === k.childId ? '#C6FF1A' : 'transparent', textDecoration: 'none', fontWeight: 700 }}>
              {k.firstName}
            </Link>
          ))}
        </div>
      )}
      {selected && <ChildRoutine parentId={user.id} childId={selected.childId} />}
    </div>
  );
}

async function ChildRoutine({ parentId, childId }: { parentId: string; childId: string }) {
  const [routine, recovery, fitness] = await Promise.all([
    parentRoutineFor(parentId, childId),
    parentRecoveryFor(parentId, childId),
    parentFitnessFor(parentId, childId),
  ]);
  const age = recovery.ok ? recovery.age : fitness.ok ? fitness.age : null;
  const row = age != null ? ecbRowForAge(age) : null;
  const w = W.recovery.workload;
  const limit = w.matchLimits.find((x) => x.age === row);
  const weekly = w.weekly.find((x) => x.age === row);
  const rest = w.rest.find((x) => x.age === row);
  const weekAgo = new Date();
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 7);
  const weekAgoKey = weekAgo.toISOString().slice(0, 10);
  const last7 = recovery.ok ? recovery.rows.filter((r) => r.date >= weekAgoKey) : [];

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {!routine.ok ? <Note>{routine.error}</Note> : <ParentRoutineBuilder childId={childId} initialIds={routine.itemIds} initialTicks={routine.ticks} />}
      <GuardianWellnessReport childId={childId} />

      <section style={{ display: 'grid', gap: 8 }}>
        <h2 style={{ margin: 0 }}>Recovery and workload</h2>
        {!recovery.ok ? <Note>{recovery.error}</Note> : (
          <>
            {recovery.logAllowed ? <ParentRecoveryForm childId={childId} /> : <Note>The recovery log opens at 14, with consent.</Note>}
            <h3 style={{ margin: 0, fontSize: 16 }}>Last 7 days</h3>
            {last7.length === 0 ? <Note>Nothing logged in the last 7 days.</Note> : (
              <ul>{last7.map((r) => <li key={r.id}>{r.date}: {r.activity ?? 'Logged'}{r.soreness != null ? `, soreness ${r.soreness}` : ''}</li>)}</ul>
            )}
          </>
        )}
      </section>

      <section style={{ display: 'grid', gap: 8 }}>
        <h2 style={{ margin: 0 }}>ECB under-18 fast bowling</h2>
        {age == null || !row ? <Note>Add the junior date of birth to show the right figures.</Note> : (
          <>
            {adultGuidanceLabel(age) && <p>{adultGuidanceLabel(age)}</p>}
            <p>Showing the figures for {row}.</p>
            <ul>
              <li>Overs per spell: {limit?.perSpell}</li>
              <li>Overs per day: {limit?.perDay}</li>
              <li>Target overs per week: {weekly?.target}</li>
              <li>Rest after 0 / 1 / 2 days: {rest?.rest0} / {rest?.rest1} / {rest?.rest2}</li>
            </ul>
            <p>{w.buildUpNote}</p>
            {buildUpColumn(age) && <p>Build-up column: {buildUpColumn(age)}</p>}
          </>
        )}
      </section>

      <section style={{ display: 'grid', gap: 8 }}>
        <h2 style={{ margin: 0 }}>Fitness by age band</h2>
        {!fitness.ok ? <Note>{fitness.error}</Note> : !fitness.bands ? <Note>Add the junior date of birth to show the right band.</Note> : fitness.bands.map((b) => (
          <div key={b.key}>
            <h3 style={{ margin: 0 }}>{b.label}</h3>
            <p>{b.note}</p>
            {b.blocks.map((block) => (
              <div key={block.key}>
                <strong>{block.title}</strong>
                <ul>{block.steps.map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
            ))}
          </div>
        ))}
      </section>
    </div>
  );
}

async function GuardianWellnessReport({ childId }: { childId: string }) {
  const { verifiedChildForParent } = await import('@/lib/parent/routine');
  const { requireUser } = await import('@/lib/auth/server');
  const user = await requireUser();
  const child = await verifiedChildForParent(user.id, childId);
  if (!child) return null;
  const from = lastDays(ukToday(), 28)[0];
  const admin = createAdminClient();
  const [{ count: checkCount }, { count: recoveryCount }] = await Promise.all([
    admin.from('wellness_readiness').select('id', { count: 'exact', head: true }).eq('user_id', child.linkedUserId).gte('check_date', from),
    admin.from('wellness_recovery').select('id', { count: 'exact', head: true }).eq('user_id', child.linkedUserId).gte('log_date', from),
  ]);
  return <WellnessReportCard junior childId={childId} hasData={(checkCount ?? 0) > 0 || (recoveryCount ?? 0) > 0} />;
}
