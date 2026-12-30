'use client';

import type { DbsCheck } from '@/lib/types/parent';
import { DBS_TYPE_LABELS } from '@/lib/types/parent';
import '@/components/phase09c/p9c.css';

const CHECKED_AT = Date.now();

interface Props {
  checks: (DbsCheck & { user_name: string })[];
}

const KIND: Record<string, 'ok' | 'bad' | 'warn' | 'neutral'> = { valid: 'ok', expired: 'bad', pending: 'warn', rejected: 'bad' };

export default function DbsCheckList({ checks }: Props) {
  const daysLeft = (d: string) => (new Date(d).getTime() - CHECKED_AT) / (1000 * 60 * 60 * 24);
  const expiringSoon = checks.filter(c => c.status === 'valid' && !!c.expiry_date && daysLeft(c.expiry_date) <= 90);

  return (
    <section className="p9c">
      <h3 className="p9c-h2" style={{ margin: 0 }}>DBS and background checks ({checks.length})</h3>

      {expiringSoon.length > 0 && (
        <div className="p9c-alert" role="alert">
          <b>{expiringSoon.length} DBS check{expiringSoon.length !== 1 ? 's' : ''} expiring within 90 days</b>
          <p>{expiringSoon.map(c => c.user_name).join(', ')}</p>
        </div>
      )}

      {checks.length === 0 ? (
        <p className="p9c-plate p9c-note">No DBS checks on record.</p>
      ) : (
        <div className="p9c-plate p9c-table-wrap" role="region" aria-label="DBS checks table" tabIndex={0}>
          <table className="p9c-table">
            <thead>
              <tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Status</th><th scope="col">Issued</th><th scope="col">Expires</th></tr>
            </thead>
            <tbody>
              {checks.map(c => {
                const isExpiring = c.status === 'valid' && !!c.expiry_date && daysLeft(c.expiry_date) <= 90;
                return (
                  <tr key={c.id}>
                    <td className="name">{c.user_name}</td>
                    <td>{DBS_TYPE_LABELS[c.check_type]}</td>
                    <td><span className="p9c-tag" data-k={KIND[c.status] ?? 'neutral'}>{c.status}</span></td>
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>{c.issue_date ?? '—'}</td>
                    <td className={isExpiring ? 'alert' : undefined} style={{ fontVariantNumeric: 'tabular-nums' }}>{c.expiry_date ?? '—'}{isExpiring ? ' (expiring)' : ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
