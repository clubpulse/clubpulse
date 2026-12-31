import Link from 'next/link';
import { requireDevPreview } from '@/dev-preview/require';

export default async function Index() {
  requireDevPreview();
  const { AUDIENCES } = await import('@/dev-preview/fixtures');
  const { SCREENS } = await import('@/dev-preview/screens');
  return (
    <main style={{ padding: 24, fontFamily: 'Inter, sans-serif' }}>
      <h1>Preview index</h1>
      {Object.entries(AUDIENCES).map(([who, a]) => (
        <section key={who}><h2>{a.label}</h2>
          <ul>{SCREENS.map((s) => <li key={s.id}><Link href={`/dev-preview/${s.id}?who=${who}`}>P{s.priority} {s.title} ({s.state})</Link></li>)}</ul>
        </section>
      ))}
    </main>
  );
}
