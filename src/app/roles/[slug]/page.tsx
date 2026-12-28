import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PublicShell } from '@/components/public/PublicShell';
import { PlayersPage } from '@/components/public/players/PlayersPage';
import { CoachesPage } from '@/components/public/coaches/CoachesPage';
import { ParentsPage } from '@/components/public/parents/ParentsPage';
import { PLAYERS } from '@/components/public/players/copy';
import { COACHES } from '@/components/public/coaches/copy';
import { PARENTS } from '@/components/public/parents/copy';

type Slug = 'players' | 'coaches' | 'parents';
type Def = { meta: { title: string; description: string }; accent: string; page: () => ReactNode };
const ROLES: Record<Slug, Def> = {
  players: { meta: { title: PLAYERS.metaTitle, description: PLAYERS.metaDescription }, accent: '#C6FF1A', page: () => <PlayersPage /> },
  coaches: { meta: { title: COACHES.metaTitle, description: COACHES.metaDescription }, accent: '#FBBF24', page: () => <CoachesPage /> },
  parents: { meta: { title: PARENTS.metaTitle, description: PARENTS.metaDescription }, accent: '#F0E2BE', page: () => <ParentsPage /> },
};
const isRole = (s: string): s is Slug => Object.prototype.hasOwnProperty.call(ROLES, s);

export const dynamicParams = false;
export function generateStaticParams() { return (Object.keys(ROLES) as Slug[]).map((slug) => ({ slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return isRole(slug) ? { title: { absolute: ROLES[slug].meta.title }, description: ROLES[slug].meta.description } : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isRole(slug)) notFound();
  const def = ROLES[slug];
  return <PublicShell page={slug} current={slug} accent={def.accent}>{def.page()}</PublicShell>;
}
