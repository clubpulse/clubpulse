import type { Metadata } from 'next';
import { CoachDesk } from '@/components/academy/CoachDesk';
import { AcademyBackLink } from '@/components/academy/AcademyBackLink';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Coach desk' };

export default function CoachPage() {
  return (
    <div data-academy-screen="coach-desk" style={{ maxWidth: 680, margin: '0 auto', padding: '16px 16px 40px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <AcademyBackLink />
      <h1 style={{ margin: 0, fontFamily: 'var(--font-syne), var(--font-inter), sans-serif', fontWeight: 800, fontSize: 30, lineHeight: 1.1, color: '#101211' }}>Coach desk</h1>
      <CoachDesk />
    </div>
  );
}
