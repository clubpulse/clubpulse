import { notFound } from 'next/navigation';
import { requireDevPreview } from '@/dev-preview/require';

export default async function PreviewScreen({ params, searchParams }: { params: Promise<{ screen: string }>; searchParams: Promise<{ who?: string }> }) {
  requireDevPreview();
  const { PreviewChrome } = await import('@/dev-preview/Chrome');
  const { SCREENS } = await import('@/dev-preview/screens');
  const { screen } = await params;
  const { who = 'adult-player' } = await searchParams;
  const entry = SCREENS.find((s) => s.id === screen);
  if (!entry) notFound();
  return <PreviewChrome who={who}>{entry.render()}</PreviewChrome>;
}
