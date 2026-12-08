import { redirect } from 'next/navigation';

// Find a teammate is now Find a Partner. The old address still works and keeps the filters in the link.
export default async function MatchPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const keep = new URLSearchParams({ view: 'find' });
  for (const k of ['scope', 'want', 'role', 'standard', 'availability', 'within', 'open']) { if (sp[k]) keep.set(k, sp[k]!); }
  redirect(`/community/partnerships?${keep.toString()}`);
}
