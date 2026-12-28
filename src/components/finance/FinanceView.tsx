import '@/components/phase08c/p8c.css';
import { FinanceChart } from '@/components/finance/FinanceChart';
import { formatPence, type FinanceEntry, type FinanceMonthSummary } from '@/lib/types/finance';

type Stats = { total_income_pence: number; total_expense_pence: number; net_pence: number } | null;
export type FinanceViewState = 'ready' | 'no-club';

/** Presentation only: every value arrives as a prop, so the page keeps all data loading and permissions. */
export function FinanceView({ state = 'ready', stats, summaries, entries, unavailable = false }: {
  state?: FinanceViewState; stats: Stats; summaries: FinanceMonthSummary[]; entries: FinanceEntry[]; unavailable?: boolean;
}) {
  if (state === 'no-club') {
    return <div className="p8c"><p className="p8c-plate p8c-note" role="alert">You are not a member of any club.</p></div>;
  }
  const net = stats?.net_pence ?? 0;
  return (
    <div className="p8c">
      <header className="p8c-head">
        <h1>Club Finance</h1>
        <p>Running balance and recent activity</p>
      </header>

      {unavailable ? <p className="p8c-plate p8c-note" role="alert">Finance figures could not be loaded just now. Try again shortly.</p> : null}

      <div className="p8c-figures">
        <div className="p8c-figure" style={{ ['--k' as string]: '#4ade80' }}>
          <span>Total income</span><b className="p8c-in">{stats ? formatPence(stats.total_income_pence) : 'Unavailable'}</b><small>All recorded income</small>
        </div>
        <div className="p8c-figure" style={{ ['--k' as string]: '#f87171' }}>
          <span>Total expenses</span><b className="p8c-out">{stats ? formatPence(stats.total_expense_pence) : 'Unavailable'}</b><small>All recorded spending</small>
        </div>
        <div className="p8c-figure" style={{ ['--k' as string]: net >= 0 ? '#4ade80' : '#f87171' }}>
          <span>Net balance</span><b className={net >= 0 ? 'p8c-in' : 'p8c-out'}>{stats ? formatPence(stats.net_pence) : 'Unavailable'}</b><small>{stats ? (net >= 0 ? 'Income ahead of spending' : 'Spending ahead of income') : 'No figure'}</small>
        </div>
      </div>

      <section>
        <h2 className="p8c-h2">Monthly summary</h2>
        <FinanceChart summaries={summaries} />
      </section>

      <section>
        <h2 className="p8c-h2">Recent entries</h2>
        <div className="p8c-plate">
          {entries.length === 0 ? (
            <p className="p8c-note">No entries yet.</p>
          ) : (
            <div className="p8c-table-wrap">
              <table className="p8c-table">
                <thead><tr><th>Date</th><th>Description</th><th>Category</th><th className="num">Amount</th></tr></thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr key={entry.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{new Date(entry.entry_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })}</td>
                      <td>{entry.description}</td>
                      <td>{entry.category}</td>
                      <td className={`num ${entry.entry_type === 'income' ? 'p8c-in' : 'p8c-out'}`}>
                        <small>{entry.entry_type === 'income' ? 'Income' : 'Expense'}</small>{entry.entry_type === 'income' ? '+' : '−'}{formatPence(entry.amount_pence)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
