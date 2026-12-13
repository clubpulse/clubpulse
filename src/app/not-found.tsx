import type { Metadata } from 'next';
import Link from 'next/link';
import { V6Nav } from '@/components/v6/V6Nav';
import { V6Footer } from '@/components/v6/V6Footer';
import '@/components/v6/v6.css';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'That page does not exist. Head back to the SHIFTUP home page.',
  robots: { index: false, follow: false },
};

// Next serves this with a 404 status for any route that does not exist.
export default function NotFound() {
  return (
    <div className="v6" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--su-ink)', color: 'var(--su-white)' }}>
      <V6Nav />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', gap: 20, padding: '160px max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) 96px' }}>
        <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--su-lime)' }}>Error 404</span>
        <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 'clamp(40px,7vw,104px)', lineHeight: 1, letterSpacing: '-.02em' }}>Page not found</h1>
        <p style={{ margin: 0, maxWidth: '46ch', fontSize: 17, lineHeight: 1.55, color: 'rgba(255,255,255,.85)', textAlign: 'left' }}>
          That page does not exist, or it has moved. Head back to the home page and pick up from there.
        </p>
        <Link href="/" className="v6hv1" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 52, padding: '0 30px', borderRadius: 999, background: 'var(--su-lime)', color: 'var(--su-ink)', fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 17, marginTop: 8 }}>
          Back to home
        </Link>
      </main>
      <V6Footer />
    </div>
  );
}
