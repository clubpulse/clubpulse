import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { juniorAcademy } from '@/lib/academy/refine';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Junior Academy' };

export default async function JuniorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const res = await juniorAcademy(user.id, id);
  if (!res.ok) {
    if (res.status === 404) notFound();
    return (
      <div style={{ maxWidth: 680, margin: '0 auto', padding: 16 }}>
        <p><Link href="/academy">← Academy</Link></p>
        <h1>Junior Academy</h1>
        <p role="alert">{res.error}</p>
      </div>
    );
  }
  const view = res.view;
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16 }}>
      <p><Link href="/academy">← Academy</Link></p>
      <h1>{view.name}</h1>
      <p>{view.level} · {view.passed} of {view.total} lessons passed</p>
      <h2>Lessons</h2>
      <ul>{view.tracks.map((t) => <li key={t.title}>{t.title}: {t.done} of {t.total}</li>)}</ul>
      <h2>This week</h2>
      {view.plan ? <p>{view.plan.title}. {view.plan.summary}</p> : <p>No practice plan yet.</p>}
      {view.assigned.length > 0 && <p>From their coach: {view.assigned.join(', ')}</p>}
      <h2>Certificates</h2>
      {view.certificates.length === 0 ? <p>None yet.</p> : <ul>{view.certificates.map((c) => <li key={c}>{c}</li>)}</ul>}
    </div>
  );
}
