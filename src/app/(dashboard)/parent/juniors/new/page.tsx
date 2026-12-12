import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { AddJuniorForm } from '@/components/community/JuniorForms';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Add a junior' };

export default async function NewJuniorPage() {
  await requireUser();
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: "'Inter', sans-serif" }}>
      <p><Link href="/parent/juniors" style={{ color: '#C6FF1A' }}>My Juniors</Link></p>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, letterSpacing: '-0.03em' }}>Add a junior</h1>
      <p style={{ opacity: 0.75 }}>The link starts unverified. A club admin confirms it. Only an adult with a date of birth on their account can add a child.</p>
      <AddJuniorForm />
    </div>
  );
}
