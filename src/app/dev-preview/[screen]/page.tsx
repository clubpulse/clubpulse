import { notFound } from 'next/navigation';
import { PreviewChrome } from '@/dev-preview/Chrome';
import { SCREENS } from '@/dev-preview/screens';

export default async function PreviewScreen({ params, searchParams }: { params: Promise<{ screen: string }>; searchParams: Promise<{ who?: string }> }) {
  const { screen } = await params;
  const { who = 'adult-player' } = await searchParams;
  const entry = SCREENS.find((s) => s.id === screen);
  if (!entry) notFound();
  return <PreviewChrome who={who}>{entry.render()}</PreviewChrome>;
}
