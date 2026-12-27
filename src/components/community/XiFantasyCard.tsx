import Link from 'next/link';
import { AppIcon } from '@/components/app/AppIcon';

/**
 * Community entry to The XI fantasy cricket site. One Lime button. It opens The XI inside SHIFTUP
 * at /community/fantasy, which signs the person in and keeps the SHIFTUP shell around the contest.
 * Hidden unless NEXT_PUBLIC_SHOW_XI_FANTASY is exactly "true".
 */
export function XiFantasyCard() {
  if (process.env.NEXT_PUBLIC_SHOW_XI_FANTASY !== 'true') return null;
  return (
    <div className="app-card" style={{ border: '1px solid rgba(198,255,26,0.28)', borderRadius: '16px', padding: '16px', gap: '10px', background: '#121A36' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <AppIcon name="flame" size={22} style={{ color: '#94A3B8' }} />
        <span style={{ fontFamily: 'var(--font-display, inherit)', fontWeight: 800, fontSize: '18px', lineHeight: 1.2 }}>The XI Fantasy</span>
      </div>
      <span style={{ fontSize: '13px', lineHeight: 1.45, color: 'rgba(255,255,255,0.75)' }}>
        Pick your team, join contests and play for the week. Contest play earns SHIFTUP Scores.
      </span>
      <Link
        href="/community/fantasy"
        style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', alignSelf: 'flex-start',
          minHeight: '44px', padding: '0 20px', borderRadius: '999px', background: '#C6FF1A', color: '#0A1024',
          fontWeight: 700, fontSize: '15px', textDecoration: 'none',
        }}
      >
        Open The XI
        <AppIcon name="arrow" size={16} />
      </Link>
    </div>
  );
}
