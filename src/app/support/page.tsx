import type { Metadata } from 'next';
import Link from 'next/link';
import { SupportSignposts } from '@/components/support/SupportSignposts';

export const metadata: Metadata = {
  title: 'Support and safeguarding',
  description: 'Who to contact if you are worried about yourself or a child. Free, open to everyone, no account needed.',
};

// Public. No sign-in, no consent and no personal data: this page must work for a visitor who is signed out, a junior
// whose account is waiting for a parent, and a locked account.
export default function SupportPage() {
  return (
    <main style={{ minHeight: '100vh', background: '#0A1024', color: '#fff', padding: '32px 16px' }}>
      <div style={{ maxWidth: 640, margin: '0 auto', display: 'grid', gap: 16 }}>
        <h1 style={{ margin: 0, fontSize: 28 }}>Support and safeguarding</h1>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.85)' }}>
          You do not need to be in a crisis to talk to someone. You do not need a SHIFTUP account, and nobody at SHIFTUP sees who opens this page. These services are free to contact.
        </p>
        <SupportSignposts />
        <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>
          This is information, not medical advice. <Link href="/safeguarding" style={{ color: '#C6FF1A' }}>How SHIFTUP approaches safeguarding</Link>.
        </p>
      </div>
    </main>
  );
}
