'use client';
// The first thing the film step does: for a player under 13 with no consent yet, the guardian screen (A0b) comes
// before the camera. Offline, Analysis cannot run, so the page says so while the text stays readable.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useOnline } from '@/lib/use-online';
import { ConsentForm } from '@/components/academy/v1/ConsentForm';
import { primaryButton } from '@/components/academy/v1/ui';

export function FilmGate({ href, lessonHref }: { href: string; lessonHref: string }) {
  const [needed, setNeeded] = useState<boolean | null>(null);
  const online = useOnline();
  useEffect(() => {
    fetch('/api/academy/v1/consent').then((r) => (r.ok ? r.json() : null)).then((j: { needed?: boolean } | null) => setNeeded(j?.needed ?? false)).catch(() => setNeeded(false));
  }, []);
  if (needed === null) return <p style={{ margin: 0, color: 'rgba(255,255,255,0.7)' }}>One moment.</p>;
  if (needed) return <ConsentForm onDone={() => setNeeded(false)} notNowHref={lessonHref} />;
  if (!online) return <p role="status" data-academy-state="offline" style={{ margin: 0, padding: 16, borderRadius: 16, background: '#F0E2BE', color: '#0A1024' }}>You are offline. Filming needs a connection to analyse. Your theory and drill text are still open.</p>;
  return <Link href={href} style={primaryButton} data-film-open="true">Open the camera</Link>;
}
