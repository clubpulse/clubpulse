import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { loadReplay } from '@/lib/net-lab/replay/server';
import { ClipReplay } from '@/components/net-lab-replay/ClipReplay';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Net Lab replay', robots: { index: false } };

/**
 * One ball, replayed from its own clip with the ball, bat and body overlays. Open to the player who filmed it and a coach linked to them, nobody else.
 * Also what the phone shows in its replay sheet (embed=1 drops the page chrome).
 */
export default async function NetLabReplayPage({ params, searchParams }: { params: Promise<{ ballId: string }>; searchParams: Promise<{ embed?: string }> }) {
  const user = await requireUser();
  const { ballId } = await params;
  const q = await searchParams;
  const res = await loadReplay(user.id, ballId);
  if (!res.ok) {
    if (res.status === 404) notFound();
    return (
      <main className="mx-auto max-w-xl p-6 text-white"><p role="alert" className="rounded-2xl bg-[#0F1730] p-4 text-[#F0E2BE] ring-1 ring-white/10">{res.error}</p></main>
    );
  }
  const d = res.data;
  const embed = q.embed === '1';
  return (
    <div className="min-h-dvh bg-[#0A1024] text-white">
      <main className={`mx-auto max-w-6xl ${embed ? 'p-2' : 'p-4 lg:p-8'}`}>
        {!embed && <h1 className="mb-3 text-2xl font-extrabold" style={{ fontFamily: 'var(--font-syne, inherit)' }}>{d.label}</h1>}
        <ClipReplay ballId={d.ballId} clipUrl={d.clipUrl} hand={d.hand} cameraEnd={d.cameraEnd} title={d.label} pose={d.pose} poseState={d.poseRecord.state} canReadBody={d.as === 'owner'} releaseKph={d.releaseKph} />
      </main>
    </div>
  );
}
