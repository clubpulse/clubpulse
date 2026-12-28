// Authenticated application component kit. Small, typed, server-safe (Tabs is the only client component).
// Existing screens migrate to it one at a time; nothing here replaces the older components on its own.

import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import './kit.css';
import type { Tone } from './tokens';

export { Tabs, TabPanel } from './Tabs';
export { KIT } from './tokens';
export type { Tone, PillarKey } from './tokens';

/** The one h1 on a page. */
export function PageHeading({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return <header><h1 className="k-h1">{children}</h1>{sub ? <p className="k-h1-sub">{sub}</p> : null}</header>;
}

export function SectionHeading({ children, note, level = 2 }: { children: ReactNode; note?: ReactNode; level?: 2 | 3 }) {
  const Tag = level === 2 ? 'h2' : 'h3';
  return <div className="k-section-head"><Tag className="k-h2">{children}</Tag>{note ? <span className="k-section-note">{note}</span> : null}</div>;
}

export function Panel({ children, accent, label }: { children: ReactNode; accent?: string; label?: string }) {
  const style = accent ? ({ '--k-accent': accent } as CSSProperties) : undefined;
  return <section className="k-panel" data-accent={accent ? '' : undefined} style={style} aria-label={label}>{children}</section>;
}

export function StatList({ children, label }: { children: ReactNode; label?: string }) {
  return <ul className="k-stat-list" aria-label={label}>{children}</ul>;
}

/** One row of a list of statistics. Numbers use tabular figures. With href the whole row is a link. */
export function StatRow({ label, sub, value, href }: { label: ReactNode; sub?: ReactNode; value?: ReactNode; href?: string }) {
  const body = (
    <>
      <span className="k-stat-label">{label}{sub ? <span className="k-stat-sub">{sub}</span> : null}</span>
      {value !== undefined ? <span className="k-stat-value">{value}</span> : null}
    </>
  );
  return <li>{href ? <Link href={href} className="k-stat">{body}</Link> : <div className="k-stat">{body}</div>}</li>;
}

/** Status as words plus a shape, never colour alone. */
export function StatusLabel({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className="k-status" data-tone={tone}>{children}</span>;
}

type ActionProps = { children: ReactNode; variant?: 'primary' | 'secondary' };
export function ActionLink({ href, children, variant = 'primary' }: ActionProps & { href: string }) {
  return <Link href={href} className="k-action" data-variant={variant}>{children}</Link>;
}
export function ActionButton({ children, variant = 'primary', onClick, type = 'button' }: ActionProps & { onClick?: () => void; type?: 'button' | 'submit' }) {
  return <button type={type} className="k-action" data-variant={variant} onClick={onClick}>{children}</button>;
}

/** Loading: announced politely, with a shape that matches the content that is coming. */
export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="k-state" role="status" aria-live="polite">
      <span className="k-skeleton" aria-hidden /><span className="k-skeleton" data-short aria-hidden />
      <p>{label}</p>
    </div>
  );
}

/** Nothing here yet, and what to do about it. */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="k-state"><strong>{title}</strong>{children ? <p>{children}</p> : null}{action}</div>;
}

/** Something failed. Distinct from empty: it says it could not load and offers a way to try again. */
export function ErrorState({ title = 'We could not load this', children, action }: { title?: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="k-state" role="alert"><strong>{title}</strong>{children ? <p>{children}</p> : null}{action}</div>;
}

/** Not available to this account right now (a feature that is closed, or needs a plan). Not an error and not empty. */
export function UnavailableState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="k-state" data-state="unavailable"><strong>{title}</strong>{children ? <p>{children}</p> : null}{action}</div>;
}

/** A short, honest account of what a number is and what it cannot tell you. */
export function MeasurementNote({ title = 'How this is measured', children }: { title?: string; children: ReactNode }) {
  return <details className="k-note"><summary>{title}</summary><p>{children}</p></details>;
}
