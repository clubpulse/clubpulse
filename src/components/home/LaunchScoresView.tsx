import { CLUB_ADMIN_NOTE } from '@/lib/rewards/v1';
import Link from 'next/link';
import { AppIcon } from '@/components/app/AppIcon';
import { formatScores } from '@/lib/utils/format';
import type { LaunchScoresScreen } from '@/lib/scores/launch-screen';
import '@/components/phase09b/p9b.css';

/** Signed-in Scores screen: spendable wallet first, then weekly earnings, then how to redeem. Presentation only. */
export function LaunchScoresView({ data, kitDiscountsOpen }: { data: LaunchScoresScreen; kitDiscountsOpen: boolean }) {
  return (
    <div className="p9b">
      <section className="p9b-figure" aria-label="Scores balance">
        <p className="p9b-kicker">READY TO SPEND</p>
        <strong className="big stat-num">{formatScores(data.balance)}</strong>
        <p>Spendable Scores in your wallet</p>
      </section>

      <div className="p9b-stats">
        <div className="p9b-stat">
          <span className="label">This week</span>
          <b>{formatScores(data.weekly)}</b>
          {data.isPersonalBest && <span className="p9b-flag">Personal best</span>}
          <span className="note">Resets every {data.resets}</span>
        </div>
        <div className="p9b-stat"><span className="label">Best week</span><b>{formatScores(data.best)}</b></div>
        <div className="p9b-stat"><span className="label">Season</span><b>{formatScores(data.season)}</b></div>
      </div>

      <section className="p9b-plate">
        <p className="lead">Swap Scores for rewards, gift cards, merch and kit discounts.</p>
        <Link href="/marketplace" className="p9b-btn primary">Redeem Scores</Link>
        {kitDiscountsOpen && (
          <Link href="/kit-discounts" className="p9b-row-link" style={{ marginTop: 14 }}>
            <span>
              <span className="t">Kit Discounts</span>
              <span className="s">Spend Scores on cricket kit deals</span>
            </span>
            <span className="chev"><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
          </Link>
        )}
      </section>

      <section className="p9b-plate">
        <h2>What earns Scores</h2>
        <p>{data.canEarn ? 'Each one counts once for each real event, and there is no weekly limit.' : CLUB_ADMIN_NOTE}</p>
        <ul className="p9b-rules">
          {data.earn.map((r) => (
            <li key={r.key}>
              <span className="what">{r.label}</span>
              <b className="pts">+{r.points}</b>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
