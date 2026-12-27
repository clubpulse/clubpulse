import { CLUB_ADMIN_NOTE } from '@/lib/rewards/v1';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { AppIcon } from '@/components/app/AppIcon';
import { formatScores } from '@/lib/utils/format';
import type { LaunchScoresScreen } from '@/lib/scores/launch-screen';

const display = "var(--font-syne), 'Barlow Condensed', sans-serif";
const panel: CSSProperties = { background: '#121A36', borderRadius: 20, padding: '16px 18px', border: '1px solid rgba(255,255,255,0.08)' };
const muted: CSSProperties = { fontSize: 13, color: 'rgba(255,255,255,0.72)' };

/** Signed-in Scores screen: spendable wallet first, then weekly earnings, then how to redeem. */
export function LaunchScoresView({ data, kitDiscountsOpen }: { data: LaunchScoresScreen; kitDiscountsOpen: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 560, fontFamily: "'Inter', sans-serif" }}>
      <section style={{ ...panel, background: 'linear-gradient(135deg, #1A2748 0%, #121A36 55%, #1C2A18 100%)', padding: 20 }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: 'rgba(255,255,255,0.72)' }}>READY TO SPEND</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <span style={{ color: '#C6FF1A', display: 'inline-flex' }}><AppIcon name="star" size={28} stroke={2} draw={false} /></span>
          <strong style={{ fontFamily: display, fontWeight: 800, fontSize: 44, letterSpacing: '-0.03em', lineHeight: 1, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>{formatScores(data.balance)}</strong>
        </div>
        <p style={{ ...muted, margin: '8px 0 0' }}>Spendable Scores in your wallet</p>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
        <div style={panel}>
          <span style={muted}>This week</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
            <b style={{ fontFamily: display, fontWeight: 800, fontSize: 26, color: '#fff' }}>{formatScores(data.weekly)}</b>
            {data.isPersonalBest && <span style={{ fontSize: 11, fontWeight: 800, color: '#C6FF1A', border: '1px solid rgba(198,255,26,0.45)', borderRadius: 999, padding: '3px 8px' }}>Personal best</span>}
          </div>
          <span style={{ ...muted, display: 'block', marginTop: 6 }}>Resets every {data.resets}</span>
        </div>
        <div style={panel}><span style={muted}>Best week</span><b style={{ display: 'block', fontFamily: display, fontWeight: 800, fontSize: 26, color: '#fff', marginTop: 6 }}>{formatScores(data.best)}</b></div>
        <div style={panel}><span style={muted}>Season</span><b style={{ display: 'block', fontFamily: display, fontWeight: 800, fontSize: 26, color: '#fff', marginTop: 6 }}>{formatScores(data.season)}</b></div>
      </div>

      <section style={panel}>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45, color: 'rgba(255,255,255,0.86)' }}>Swap Scores for rewards, gift cards, merch and kit discounts.</p>
        <Link href="/marketplace" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginTop: 14, minHeight: 48, padding: '0 20px', borderRadius: 999, background: '#C6FF1A', color: '#0A1024', fontSize: 15, fontWeight: 800, textDecoration: 'none' }}>Redeem Scores</Link>
        {kitDiscountsOpen && (
          <Link href="/kit-discounts" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, minHeight: 48, padding: '0 4px', color: '#fff', textDecoration: 'none' }}>
            <span>
              <span style={{ display: 'block', fontSize: 15, fontWeight: 700 }}>Kit Discounts</span>
              <span style={muted}>Spend Scores on cricket kit deals</span>
            </span>
            <span style={{ color: '#C6FF1A', display: 'inline-flex', transform: 'rotate(-90deg)' }}><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
          </Link>
        )}
      </section>

      <section style={panel}>
        <h2 style={{ margin: 0, fontFamily: display, fontWeight: 800, fontSize: 18, color: '#fff' }}>What earns Scores</h2>
        <p style={{ ...muted, margin: '6px 0 0' }}>{data.canEarn ? 'Each one counts once for each real event, and there is no weekly limit.' : CLUB_ADMIN_NOTE}</p>
        <ul style={{ listStyle: 'none', margin: '14px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {data.earn.map((r) => (
            <li key={r.key} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ flex: 1, fontSize: 15, color: '#fff' }}>{r.label}</span>
              <b style={{ fontFamily: display, fontWeight: 800, fontSize: 16, color: '#C6FF1A' }}>+{r.points}</b>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
