import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { getCertificate } from '@/lib/academy/service';
import { isCertificateKey } from '@/lib/academy/logic';

export const metadata: Metadata = { title: 'Academy certificate' };

export default async function CertificatePage({ params }: { params: Promise<{ track: string }> }) {
  const { track } = await params;
  if (!isCertificateKey(track)) notFound();
  const user = await requireUser();
  const cert = await getCertificate(user.id, track);
  if (!cert) {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '8px 0 24px', color: '#101211' }}>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#0B5E57' }}>Academy</p>
        <h1 style={{ margin: '8px 0', fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 'clamp(32px, 5vw, 48px)', textTransform: 'uppercase' }}>Not finished yet</h1>
        <p style={{ color: '#3d4440' }}>Pass every lesson to unlock this certificate.</p>
        <p><Link href={track === 'graduate' ? '/academy' : `/academy/tracks/${track}`} style={{ color: '#10251E', fontWeight: 700 }}>Back to the lessons</Link></p>
      </div>
    );
  }
  const date = new Date(cert.completedOn).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '8px 0 24px', color: '#101211' }}>
      <div style={{ border: '3px double #0B5E57', borderRadius: 0, padding: '48px 32px', textAlign: 'center', background: '#ffffff' }}>
        <p style={{ letterSpacing: '0.2em', textTransform: 'uppercase', margin: 0, fontWeight: 700, color: '#0B5E57' }}>SHIFTUP Academy</p>
        <p style={{ margin: '24px 0 4px', color: '#3d4440' }}>This certifies that</p>
        <h1 style={{ margin: '4px 0', fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 'clamp(28px, 6vw, 44px)', textTransform: 'uppercase' }}>{cert.name}</h1>
        <p style={{ margin: '16px 0 4px', color: '#3d4440' }}>{cert.graduate ? 'has finished all four tracks of the SHIFTUP Academy:' : 'has passed every lesson in the SHIFTUP Academy track:'}</p>
        <h2 style={{ margin: '4px 0', fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800 }}>{cert.title}</h2>
        <p style={{ margin: '24px 0 0' }}>Completed {date}</p>
        <p style={{ margin: '32px 0 0', fontSize: 12, color: '#3d4440' }}>A SHIFTUP Academy certificate. It is not an ECB or other accredited qualification.</p>
      </div>
      <p style={{ marginTop: 16, fontSize: 14, color: '#3d4440' }}>You can screenshot or print this page. Qualifications you have gained elsewhere can be logged in <Link href="/qualifications" style={{ color: '#10251E', fontWeight: 700 }}>Qualifications</Link>.</p>
    </div>
  );
}
