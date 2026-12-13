import { AdminShell } from '@/components/admin-shell/AdminShell';
import type { ReactNode } from 'react';
import { requireAdmin } from '@/lib/auth/admin';

// SHIFTUP staff dashboard (profiles.role = 'admin'). Its own route group because /admin/club and
// /admin/merchant in (admin) serve club admins and merchants, who must not hit this guard.
export default async function PlatformAdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();

  const sections = [{ label: '', links: [
    { href: '/admin', label: 'Dashboard', icon: 'chart' }, { href: '/admin/clubs', label: 'Clubs', icon: 'users' }, { href: '/admin/users', label: 'Users', icon: 'user' },
    { href: '/admin/sessions', label: 'Sessions & Highlights', icon: 'clip' }, { href: '/admin/rewards', label: 'Rewards', icon: 'coins' },
    { href: '/admin/community/reports', label: 'Community reports', icon: 'shield' }, { href: '/admin/marketplace', label: 'Marketplace', icon: 'card' },
    { href: '/admin/challenges', label: 'Challenges', icon: 'flame' }, { href: '/admin/small-group', label: 'Small-Group Sessions', icon: 'cal' },
    { href: '/admin/payouts', label: 'Coach Payouts', icon: 'card' }, { href: '/admin/promo-codes', label: 'Promo Codes', icon: 'star' },
    { href: '/admin/safeguarding', label: 'Safeguarding & DBS', icon: 'shield' }, { href: '/admin/scores-rules', label: 'Scores Rules', icon: 'coins' },
  ] }];
  return <AdminShell area="Backend admin" sections={sections} email={user.email ?? undefined} exact={['/admin']}>{children}</AdminShell>;
}
