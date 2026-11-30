import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { clubDashboardEnabled, isPreviewBuild } from '@/lib/club-dashboard/flag';
import { allowedRoles, pickRole } from '@/lib/club-dashboard/access';
import { loadClubDashboard } from '@/lib/club-dashboard/loaders';
import { getMemberRoles } from '@/lib/club-dashboard/session';
import { ClubDashboard } from '@/components/club-dashboard/ClubDashboard';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Club dashboard' };

export default async function ClubDashboardPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  // Off by default: the page does not exist unless the flag is on.
  if (!clubDashboardEnabled()) notFound();
  const user = await requireUser();
  const preview = isPreviewBuild();
  const memberRoles = preview ? [] : await getMemberRoles(user.id);
  const allowed = allowedRoles({ preview, memberRoles });
  const role = pickRole((await searchParams).role, allowed);
  if (!role) notFound();
  // The view is chosen and trimmed here, on the server. Nothing below this line receives another role's data.
  const view = loadClubDashboard(role);
  return <ClubDashboard view={view} allowed={allowed} showSwitcher={preview} />;
}
