'use client';

import '@/components/phase08c/p8c.css';
import type { FinanceMonthSummary } from '@/lib/types/finance';

interface Props {
  summaries: FinanceMonthSummary[]
}

function shortMonth(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
}

export function FinanceChart({ summaries }: Props) {
  const months = [...summaries].reverse().slice(-6);

  if (months.length === 0) {
    return <p className="p8c-plate p8c-note">No data yet. Entries will appear here once logged.</p>;
  }

  const maxPence = Math.max(...months.flatMap(m => [m.total_income_pence, m.total_expense_pence]), 1);
  const chartH = 140;
  const barW = 18;
  const gap = 6;
  const groupW = barW * 2 + gap + 20;
  const totalW = groupW * months.length;
  const labelH = 24;
  const viewW = Math.max(totalW, 320);

  return (
    <div className="p8c-plate p8c-chart">
      <ul className="p8c-legend">
        <li><i style={{ background: '#4ade80' }} />Income</li>
        <li><i style={{ background: '#f87171' }} />Expenses</li>
      </ul>
      <svg
        role="img"
        aria-label="Income and expenses by month, bars in pounds"
        width={viewW}
        height={chartH + labelH + 20}
        style={{ display: 'block', minWidth: '100%' }}
        viewBox={`0 0 ${viewW} ${chartH + labelH + 20}`}
        preserveAspectRatio="xMinYMin meet"
      >
        {[0.25, 0.5, 0.75, 1].map(frac => (
          <line key={frac} x1={0} y1={chartH - chartH * frac} x2={viewW} y2={chartH - chartH * frac}
            stroke="rgba(255,255,255,0.1)" strokeWidth={1} />
        ))}
        {months.map((m, i) => {
          const x = i * groupW + 4;
          const incH = Math.round((m.total_income_pence / maxPence) * chartH);
          const expH = Math.round((m.total_expense_pence / maxPence) * chartH);
          return (
            <g key={m.month}>
              <rect x={x} y={chartH - incH} width={barW} height={incH} rx={2} fill="#4ade80">
                <title>Income: £{(m.total_income_pence / 100).toFixed(2)}</title>
              </rect>
              <rect x={x + barW + gap} y={chartH - expH} width={barW} height={expH} rx={2} fill="#f87171">
                <title>Expenses: £{(m.total_expense_pence / 100).toFixed(2)}</title>
              </rect>
              <text x={x + barW + gap / 2} y={chartH + labelH} textAnchor="middle" fontSize={11} fill="rgba(255,255,255,0.78)">
                {shortMonth(m.month)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
