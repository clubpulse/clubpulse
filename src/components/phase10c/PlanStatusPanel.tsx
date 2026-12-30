import type { ReactNode } from 'react';
import './p10c.css';

/** One membership state on /plan (confirming, active, past due, cancelled, junior, not yet open). Pure presentation. */
export function PlanStatusPanel({ title, children, active, tone, action }: {
  title: string;
  children: ReactNode;
  active?: boolean;
  tone?: 'warn';
  action?: ReactNode;
}) {
  return (
    <section className="p10c-plate p10c-pad" style={{ borderColor: active ? '#C6FF1A' : tone === 'warn' ? '#fbbf24' : undefined, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h2 className="p10c-h2" style={{ margin: 0 }}>{title}</h2>
      <p className="p10c-muted">{children}</p>
      {action}
    </section>
  );
}
