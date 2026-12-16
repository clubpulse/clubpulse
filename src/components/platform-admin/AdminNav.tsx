'use client';

import { Glyph } from '@/components/icons/Glyph';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/admin', label: 'Dashboard', icon: 'bar-chart' },
  { href: '/admin/clubs', label: 'Clubs', icon: 'stadium' },
  { href: '/admin/users', label: 'Users', icon: 'busts-in-silhouette' },
  { href: '/admin/sessions', label: 'Sessions & Highlights', icon: 'clapper-board' },
  { href: '/admin/rewards', label: 'Rewards', icon: 'coin' },
  { href: '/admin/community/reports', label: 'Community reports', icon: 'shield' },
  { href: '/admin/marketplace', label: 'Marketplace', icon: 'shopping-bags' },
  { href: '/admin/challenges', label: 'Challenges', icon: 'trophy' },
  { href: '/admin/small-group', label: 'Small-Group Sessions', icon: 'busts-in-silhouette' },
  { href: '/admin/payouts', label: 'Coach Payouts', icon: 'banknote-with-pound-sign' },
  { href: '/admin/promo-codes', label: 'Promo Codes', icon: 'label' },
  { href: '/admin/safeguarding', label: 'Safeguarding & DBS', icon: 'shield' },
  { href: '/admin/scores-rules', label: 'Scores Rules', icon: 'white-medium-star' },
];

// Client only for the active-link highlight
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
      {LINKS.map((link) => {
        const active = link.href === '/admin' ? pathname === '/admin' : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              active ? 'bg-[rgba(198,255,26,0.20)] text-white' : 'text-neutral-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span aria-hidden><Glyph e={link.icon} /></span>
            <span className="whitespace-nowrap">{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
