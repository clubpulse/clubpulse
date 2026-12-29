import { CLUB_ADMIN_NOTE } from '@/lib/rewards/v1';
import Link from 'next/link';
import { AppIcon } from '@/components/app/AppIcon';
import { formatScores } from '@/lib/utils/format';
import type { LaunchScoresScreen } from '@/lib/scores/launch-screen';
import '@/components/v8/v8.css';

/** Signed-in Scores screen, V8: spendable wallet first, then weekly earnings, then how to redeem. Presentation only. */
export function LaunchScoresView({ data, kitDiscountsOpen }: { data: LaunchScoresScreen; kitDiscountsOpen: boolean }) {
  return (
    <div className="v8-today v8-scores">
      <header className="v8-mast">
        <div className="v8-mast-copy" aria-label="Scores balance" role="group">
          <p className="v8-eyebrow" data-tone="lime">READY TO SPEND</p>
          <h1 className="v8-h1 v8-num stat-num">{formatScores(data.balance)}</h1>
          <p className="v8-lede">Spendable Scores in your wallet. 100 Scores = £1.</p>
        </div>
        <div className="v8-focus-ctas">
          <Link href="/marketplace" className="v8-btn" data-variant="primary">Redeem Scores</Link>
        </div>
      </header>

      <dl className="v8-role-stats v8-scores-stats" aria-label="Scores earned">
        <div>
          <dt>This week</dt>
          <dd className="v8-num">{formatScores(data.weekly)}</dd>
          <dd className="v8-role-hint">{data.isPersonalBest ? 'Personal best. ' : ''}Resets every {data.resets}</dd>
        </div>
        <div><dt>Best week</dt><dd className="v8-num">{formatScores(data.best)}</dd></div>
        <div><dt>Season</dt><dd className="v8-num">{formatScores(data.season)}</dd></div>
      </dl>

      <div className="v8-next">
        <div>
          <div className="v8-section-head"><h2 className="v8-eyebrow">Spend</h2></div>
          <p className="v8-drill">Swap Scores for rewards, gift cards, merch and kit discounts.</p>
          {kitDiscountsOpen && (
            <ul className="v8-list" style={{ marginTop: 16 }}>
              <li><Link href="/kit-discounts" className="v8-row">
                <span className="v8-row-ico" aria-hidden />
                <span><strong>Kit Discounts</strong><small>Spend Scores on cricket kit deals</small></span>
                <span className="v8-row-go"><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
              </Link></li>
            </ul>
          )}
        </div>
        <div>
          <div className="v8-section-head"><h2 className="v8-eyebrow">What earns Scores</h2></div>
          <p className="v8-drill">{data.canEarn ? 'Each one counts once for each real event, and there is no weekly limit.' : CLUB_ADMIN_NOTE}</p>
          <ul className="v8-list" style={{ marginTop: 16 }}>
            {data.earn.map((r) => (
              <li key={r.key} className="v8-row" style={{ gridTemplateColumns: '1fr auto' }}>
                <span><strong>{r.label}</strong></span>
                <b className="v8-num" style={{ color: '#10251E' }}>+{r.points}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
