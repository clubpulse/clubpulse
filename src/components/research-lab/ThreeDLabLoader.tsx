'use client';
import dynamic from 'next/dynamic';

// three.js stays out of every other page's bundle: it loads only here, and only in the browser.
const ThreeDLab = dynamic(() => import('./ThreeDLab'), { ssr: false, loading: () => <LabSkeleton /> });

export function LabSkeleton() {
  return (
    <div style={{ minHeight: '100vh', background: '#04091A', color: '#CBD5E1', padding: 24, fontFamily: 'var(--font-inter)' }}>
      <div style={{ height: 360, borderRadius: 12, background: '#0B1330', maxWidth: 1200, margin: '48px auto 16px' }} />
      <p style={{ textAlign: 'center' }}>Loading private research data</p>
    </div>
  );
}

export default function ThreeDLabLoader() { return <ThreeDLab />; }
