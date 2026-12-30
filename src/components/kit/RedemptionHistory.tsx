'use client';

import { formatScores, formatDate } from '@/lib/utils/format';
import type { KitRedemption } from '@/lib/types/kit-discounts';

const STATUS_STYLES: Record<string, { background: string; color: string; label: string }> = {
  pending:   { background: 'rgba(180,83,9,0.10)', color: '#B45309', label: 'Pending' },
  fulfilled: { background: 'rgba(15,92,82,0.10)', color: '#0f5c52', label: 'Fulfilled' },
  cancelled: { background: 'rgba(16,18,17,0.06)', color: '#3d4440', label: 'Cancelled' },
  refunded:  { background: 'rgba(16,37,30,0.08)', color: '#10251E', label: 'Refunded' },
};

export function RedemptionHistory({ redemptions }: { redemptions: KitRedemption[] }) {
  if (redemptions.length === 0) {
    return (
      <div style={{ padding: '32px 24px', textAlign: 'center', borderRadius: '4px', border: '1px solid rgba(16,18,17,0.12)', background: '#FFFFFF' }}>
        <p style={{ margin: 0, fontSize: '13px', color: '#3d4440' }}>
          No kit redemptions yet. Redeem a deal above to get started.
        </p>
      </div>
    );
  }

  return (
    <div style={{ borderRadius: '4px', border: '1px solid rgba(16,18,17,0.12)', background: '#FFFFFF', overflow: 'hidden', fontFamily: "'Inter', sans-serif" }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid rgba(16,18,17,0.12)' }}>
            {['Reward', 'Scores spent', 'Date', 'Status'].map((h) => (
              <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#3d4440' }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {redemptions.map((r, i) => {
            const style = STATUS_STYLES[r.status] ?? STATUS_STYLES.pending;
            return (
              <tr
                key={r.id}
                style={{
                  borderBottom: i < redemptions.length - 1 ? '1px solid rgba(16,18,17,0.12)' : 'none',
                }}
              >
                <td style={{ padding: '12px 16px', fontSize: '13px', fontWeight: 500, color: '#101211' }}>
                  {r.reward?.title ?? 'Kit reward'}
                </td>
                <td style={{ padding: '12px 16px', fontSize: '13px', color: '#10251E', fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
                  {formatScores(r.creds_spent)}
                </td>
                <td style={{ padding: '12px 16px', fontSize: '12px', color: '#3d4440' }}>
                  {formatDate(r.redeemed_at)}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{
                    display: 'inline-block',
                    padding: '2px 9px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: 600,
                    background: style.background,
                    color: style.color,
                  }}>
                    {style.label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
