import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import '@/components/layout/app-v6.css';
import '@/components/v8/v8.css';
import '@/components/v8/v8-ivory.css';
import { devPreviewAllowed } from '@/dev-preview/gate';

// Development-only creative preview. It renders existing components with clearly labelled synthetic fixtures.
// It does not exist in production: any production deployment answers 404, and so does every build except local development and protected Vercel previews of a preview/ branch. It has no data access of its own.
export const dynamic = 'force-dynamic';

export default function DevPreviewLayout({ children }: { children: ReactNode }) {
  if (!devPreviewAllowed(process.env)) notFound();
  return (
    <div className="app-v6" style={{ minHeight: '100vh', background: '#F5F4EF', color: '#101211' }}>
      <div data-preview-banner="" style={{ background: '#C6FF1A', color: '#0A1024', fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 700, padding: '6px 12px', letterSpacing: '.04em' }}>
        DEVELOPMENT PREVIEW. Existing components, synthetic fixtures. Not real data. Not available in production.
      </div>
      {children}
    </div>
  );
}
