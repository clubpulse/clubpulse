import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { getAcademy } from '@/lib/academy/service';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Skill pathways' };

export default async function PathwaysPage() {
  const user = await requireUser();
  const a = await getAcademy(user.id);
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16 }}>
      <p><Link href="/academy">← Academy</Link></p>
      <h1>Skill pathways</h1>
      <p>Four pathways. Three steps each: Beginner, Club, Advanced. A coach marks a step as learning or secure.</p>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {a.pathways.map((p) => (
          <li key={p.key} style={{ padding: '12px 0', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <Link href={`/academy/pathways/${p.key}`}><strong>{p.title}</strong></Link>
            <div style={{ opacity: 0.75 }}>{p.blurb} · {p.secure ? 'Complete' : p.currentLabel}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
