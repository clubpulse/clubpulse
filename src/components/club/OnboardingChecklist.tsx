'use client';

import Link from 'next/link';
import type { OnboardingStep } from '@/lib/admin/club-service';
import '@/components/phase09c/p9c.css';

type Props = {
  steps: OnboardingStep[];
};

export function OnboardingChecklist({ steps }: Props) {
  const done = steps.filter((s) => s.complete).length;
  const total = steps.length;
  const pct = Math.round((done / total) * 100);

  if (done === total) return null; // Hide when complete

  return (
    <section className="p9c-plate p9c-plan" aria-label="Getting started">
      <div style={{ display: 'grid', gap: 8 }}>
        <p className="kicker" style={{ margin: 0 }}>Getting started</p>
        <p className="now" style={{ fontSize: 22 }}>{done}/{total} complete</p>
        <div className="p9c-meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Setup progress"><i style={{ width: `${pct}%` }} /></div>
      </div>

      <ol className="p9c-steps">
        {steps.map((step) => (
          <li key={step.key} className="p9c-step" data-done={step.complete}>
            <Link href={step.href}>
              <span className="mark">{step.complete ? 'Done' : 'To do'}</span>
              <span style={{ minWidth: 0 }}>
                <b>{step.label}</b>
                <small>{step.description}</small>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
