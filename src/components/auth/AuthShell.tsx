import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { TrajectoryFigure } from '@/components/public/graphics';
import '@/components/public/public.css';
import '@/components/public/pages/system/system.css';

/**
 * Frame for every auth page: a Forest panel with the pitch plan on wide screens, and the form on Carbon.
 * Only presentation lives here: the forms inside (and their validation, errors, captcha and redirects) are untouched.
 * Form controls are restyled with scoped selectors in system.css so the shared Input and Button stay as they are.
 */
export function AuthShell({ title, subtitle, planLabel, children, footer }: {
  title: string;
  subtitle?: string;
  /** A paid plan carried through sign-up, shown as a chip (for example "PRO PLAN"). */
  planLabel?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="pub">
      <div className="pg-auth">
        <aside className="pg-auth-side" aria-hidden="true">
          <div>
            <h2>From Grassroots to <em>Greatness</em></h2>
            <p>Professional cricket technology. Built for grassroots cricket.</p>
          </div>
          <TrajectoryFigure className="pg-auth-art" stroke="rgba(245,244,239,.55)" draw />
        </aside>
        <div className="pg-auth-main">
          <nav aria-label="Back to website" style={{ display: 'contents' }}>
          <Link href="/" className="pg-auth-back">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            Back to website
          </Link>
          </nav>
          <main className="pg-auth-center" id="main">
            <div className="pg-auth-card">
              <Link href="/" aria-label="SHIFTUP home" style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>
                <BrandLogo variant="horizontal" height={40} />
              </Link>
              <div>
                <h1 className="pg-auth-title">{title}</h1>
                {subtitle ? <p className="pg-auth-sub">{subtitle}</p> : null}
              </div>
              {planLabel ? (
                <div className="pg-auth-plan"><b>{planLabel}</b><span>Create your free account, then continue to Square UK checkout. Your plan unlocks instantly.</span></div>
              ) : null}
              {children}
              {footer ? <p className="pg-auth-foot">{footer}</p> : null}
            </div>
          </main>
          <footer className="pg-auth-note">Free to start. Paid plans are month on month, cancel anytime.</footer>
        </div>
      </div>
    </div>
  );
}
