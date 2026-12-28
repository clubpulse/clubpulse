import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import '@/components/layout/app-v6.css';

// Development-only creative preview. It renders existing components with clearly labelled synthetic fixtures.
// It does not exist in production: any production build or deployment answers 404. It has no data access of its own.
export const dynamic = 'force-dynamic';

export default function DevPreviewLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production') notFound();
  return (
    <div className="app-v6" style={{ minHeight: '100vh', background: 'var(--background)', color: '#fff' }}>
      <div data-preview-banner style={{ background: '#C6FF1A', color: '#0A1024', fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 700, padding: '6px 12px', letterSpacing: '.04em' }}>
        DEVELOPMENT PREVIEW. Existing components, synthetic fixtures. Not real data. Not available in production.
      </div>
      {children}
    </div>
  );
}
