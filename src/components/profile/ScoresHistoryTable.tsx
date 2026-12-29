import { Card } from '@/components/ui/Card';
import { formatScores, formatDate } from '@/lib/utils/format';
import type { WalletTransaction, WalletTransactionKind } from '@/lib/types/scores';
import '@/components/phase09b/p9b.css';

const KIND_LABEL: Record<WalletTransactionKind, string> = {
  performance:  'Performance',
  steps:        'Steps',
  shopping:     'Shopping',
  volunteering: 'Volunteering',
  redemption:   'Redeemed',
};

/** Ledger of Scores activity. The direction label comes only from the sign of the recorded amount. */
export function ScoresHistoryTable({ items }: { items: WalletTransaction[] }) {
  return (
    <Card title="Scores history">
      <div className="p9b" style={{ maxWidth: 'none' }}>
        {items.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>No Scores activity yet.</p>
        ) : (
          <div className="p9b-tablewrap" role="region" aria-label="Scores history" tabIndex={0}>
            <table className="p9b-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">What</th>
                  <th scope="col">Type</th>
                  <th scope="col" className="num">Scores</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const dir = item.amount >= 0 ? 'in' : 'out';
                  return (
                    <tr key={item.id}>
                      <td className="date">{formatDate(item.occurred_at)}</td>
                      <td>{item.title}</td>
                      <td><span className="p9b-dir" data-dir={dir}>{KIND_LABEL[item.kind]}</span></td>
                      <td className="num p9b-amt" data-dir={dir}>{item.amount >= 0 ? '+' : ''}{formatScores(item.amount)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  );
}
