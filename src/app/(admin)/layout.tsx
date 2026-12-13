import { AdminShell } from '@/components/admin-shell/AdminShell';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { requireUser } from '@/lib/auth/server';
import { getAdminContext } from '@/lib/auth/admin';
import { RAFFLES_ENABLED } from '@/lib/nav/menu';

// Guard: club admins (club_members.role = 'admin'), merchants, and platform admins may enter.
// Each page then checks the specific right it needs.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const ctx = await getAdminContext(user.id);
  const isClubAdmin = ctx.adminClubIds.length > 0;

  if (!isClubAdmin && !ctx.isMerchant && !ctx.isPlatformAdmin) redirect('/dashboard');

  // Grouped nav sections — every admin/club/* page appears here
  const sections: { label: string; links: { href: string; label: string }[] }[] = isClubAdmin
    ? [
        {
          label: 'Club',
          links: [
            { href: '/admin/club', label: 'Overview' },
            { href: '/admin/club/members', label: 'Members' },
            { href: '/admin/club/waiting-list', label: 'Waiting list' },
            { href: '/admin/club/alumni', label: 'Alumni' },
          ],
        },
        {
          label: 'Scores & Rewards',
          links: [
            { href: '/admin/club/scores-rules', label: 'Scores controls' },
            { href: '/admin/club/attendance', label: 'Training and fees' },
            { href: '/admin/club/multipliers', label: 'Multipliers' },
            { href: '/admin/club/sport-configs', label: 'Earning rules' },
            { href: '/admin/club/fee-offset', label: 'Fee offset' },
            { href: '/admin/club/community-pot', label: 'Community pot' },
            { href: '/admin/club/sponsor-a-kid', label: 'Sponsor a kid' },
            ...(RAFFLES_ENABLED ? [{ href: '/admin/club/raffle', label: 'Raffle' }] : []),
            { href: '/admin/club/scratch-cards', label: 'Scratch cards' },
          ],
        },
        {
          label: 'Fixtures & Operations',
          links: [
            { href: '/admin/club/availability', label: 'Availability' },
            { href: '/admin/club/volunteers', label: 'Volunteers' },
            { href: '/admin/club/travel', label: 'Travel' },
            { href: '/admin/club/match-mood', label: 'Match mood' },
            { href: '/admin/club/gut-feeling', label: 'Selection gut feeling' },
            { href: '/admin/club/form-guide', label: 'Form guide' },
            { href: '/admin/club/scout-mode', label: 'Scout mode' },
            { href: '/admin/club/transfer-window', label: 'Transfer window' },
            { href: '/admin/club/auction', label: 'Player auction' },
          ],
        },
        {
          label: 'Player Development',
          links: [
            { href: '/admin/club/health', label: 'Club health' },
            { href: '/admin/club/health-report', label: 'Health report' },
            { href: '/admin/club/wellbeing', label: 'Wellbeing' },
            { href: '/admin/club/injury-intel', label: 'Injury intel' },
            { href: '/admin/club/qualifications', label: 'Qualifications' },
            { href: '/admin/club/school', label: 'School & juniors' },
          ],
        },
        {
          label: 'Club Hub',
          links: [
            { href: '/admin/club/noticeboard', label: 'Noticeboard' },
            { href: '/admin/club/documents', label: 'Documents' },
            { href: '/admin/club/club-bible', label: 'Club Bible' },
            { href: '/admin/club/charity', label: 'Charity' },
            { href: '/admin/club/curse-the-pitch', label: 'Curse the pitch' },
          ],
        },
        {
          label: 'Finance',
          links: [
            { href: '/admin/club/finance', label: 'Finance overview' },
            ...(ctx.isMerchant || ctx.isPlatformAdmin
              ? [{ href: '/admin/merchant', label: 'Merchant wallet' }]
              : []),
          ],
        },
      ]
    : [
        ...(ctx.isMerchant || ctx.isPlatformAdmin
          ? [{ label: 'Finance', links: [{ href: '/admin/merchant', label: 'Merchant wallet' }] }]
          : []),
      ];

  // SHIFTUP staff: gift cards waiting to be ordered by hand while Tango API access is off
  if (ctx.isPlatformAdmin) {
    sections.push({ label: 'SHIFTUP staff', links: [{ href: '/admin/gift-cards', label: 'Gift card orders' }, { href: '/admin/merchandise', label: 'Merchandise orders' }] });
  }

  return <AdminShell area="Club admin" sections={sections} exact={['/admin/club']}>{children}</AdminShell>;
}
