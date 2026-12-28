import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';

/**
 * Look of the SHIFTUP v6 Sign Up design for every auth page. Only presentation lives here:
 * the forms inside (and their validation, errors, captcha and redirects) are untouched.
 * Form controls are restyled with scoped selectors so the shared Input and Button stay as they are.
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
    <div className="auth-page">
      <style>{`
        .auth-page { min-height: 100vh; box-sizing: border-box; display: flex; flex-direction: column; padding: 20px clamp(16px,4vw,40px) 40px; background: #0A1024; color: #fff; font-family: var(--font-inter), Inter, system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
        .auth-page *, .auth-page *::before, .auth-page *::after { box-sizing: border-box; }
        .auth-back { align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.85); text-decoration: none; }
        .auth-back:hover { color: #C6FF1A; }
        .auth-main { flex: 1; display: grid; place-items: center; align-content: center; gap: 16px; padding: 24px 0; }
        .auth-card { width: 100%; max-width: 460px; padding: clamp(24px,4vw,40px); border-radius: 28px; background: #121A36; border: 1px solid rgba(255,255,255,.12); display: flex; flex-direction: column; gap: 22px; animation: auth-rise .5s cubic-bezier(.16,1,.3,1) both; }
        .auth-head { display: flex; flex-direction: column; gap: 8px; }
        .auth-title { margin: 0; font-family: var(--font-syne), 'Barlow Condensed', system-ui, sans-serif; font-weight: 800; font-size: clamp(30px,4vw,38px); line-height: 1; letter-spacing: -.02em; color: #fff; }
        .auth-subtitle { margin: 0; font-size: 15px; line-height: 1.5; color: rgba(255,255,255,.8); }
        .auth-plan { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 12px; background: rgba(198,255,26,.1); border: 1px solid rgba(198,255,26,.4); }
        .auth-plan b { white-space: nowrap; font-size: 12px; font-weight: 700; letter-spacing: .08em; color: #C6FF1A; }
        .auth-plan span { font-size: 13px; line-height: 1.45; color: rgba(255,255,255,.88); }
        .auth-footer { margin: 0; text-align: center; font-size: 14px; color: rgba(255,255,255,.8); }
        .auth-footer a { color: #C6FF1A; font-weight: 700; text-decoration: underline; text-underline-offset: 4px; }
        .auth-note { margin: 0; text-align: center; font-size: 12px; color: rgba(255,255,255,.7); }

        /* Form controls, restyled to the design. Selectors are scoped to the card. */
        .auth-card label { font-size: 12px !important; font-weight: 700 !important; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.8) !important; margin-bottom: 6px !important; }
        .auth-card input:not([type=checkbox]):not([type=radio]) { height: 48px; padding: 0 14px !important; border-radius: 12px !important; border: 1px solid rgba(255,255,255,.18) !important; background: #0A1024 !important; color: #fff !important; font: 500 15px var(--font-inter), Inter, sans-serif; color-scheme: dark; }
        .auth-card input::placeholder { color: rgba(255,255,255,.5) !important; }
        .auth-card input:focus-visible, .auth-card button:focus-visible, .auth-card a:focus-visible { outline: 2px solid #C6FF1A; outline-offset: 3px; box-shadow: none !important; }
        .auth-card form button[type=submit], .auth-card button.bg-brand-primary { min-height: 52px; border-radius: 999px !important; background: #C6FF1A !important; color: #0A1024 !important; font-family: var(--font-syne), 'Barlow Condensed', system-ui, sans-serif; font-size: 16px !important; font-weight: 800 !important; box-shadow: none !important; transition: transform .15s cubic-bezier(.16,1,.3,1), background-color .3s cubic-bezier(.16,1,.3,1); }
        .auth-card form button[type=submit]:hover:not(:disabled), .auth-card button.bg-brand-primary:hover:not(:disabled) { background: #D4FF4D !important; transform: translateY(-1px); }
        .auth-card form button[type=submit]:active:not(:disabled), .auth-card button.bg-brand-primary:active:not(:disabled) { transform: scale(.97); }
        .auth-card button.border-neutral-700 { min-height: 48px; border-radius: 999px !important; border: 1px solid rgba(255,255,255,.3) !important; background: transparent !important; color: #fff !important; font-size: 14px !important; font-weight: 700 !important; }
        .auth-card button.border-neutral-700:hover:not(:disabled) { border-color: rgba(255,255,255,.6) !important; background: rgba(255,255,255,.04) !important; transform: translateY(-1px); }
        .auth-card .bg-neutral-800 { background: rgba(255,255,255,.12) !important; }
        .auth-card .text-neutral-400, .auth-card .text-neutral-500 { color: rgba(255,255,255,.75) !important; }
        .auth-card a.text-neutral-400:hover { color: #C6FF1A !important; }
        /* Role choices on step 2 become the design's pills. Selection logic is unchanged. */
        .auth-card button.rounded-xl { border-radius: 16px !important; border-color: rgba(255,255,255,.25) !important; background: transparent !important; }
        .auth-card button.rounded-xl.border-brand-gold { border-color: #C6FF1A !important; background: rgba(198,255,26,.1) !important; }
        .auth-card button.rounded-xl .bg-brand-gold { background: #C6FF1A !important; color: #0A1024 !important; }
        .auth-card button.rounded-xl .text-neutral-500 { color: rgba(255,255,255,.7) !important; }
        .auth-card .text-neutral-300 { color: rgba(255,255,255,.85) !important; }
        /* Phones: links under and inside the forms are 44px tall (padding, not font size). */
        @media (max-width: 768px) {
          .auth-footer a, .auth-card form a, .auth-card .auth-link { display: inline-flex; align-items: center; min-height: 44px; }
        }
        @keyframes auth-rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) { .auth-card { animation: none; } .auth-card * { transition: none !important; } }
      `}</style>
      <nav aria-label="Back to website" style={{ alignSelf: 'flex-start' }}>
      <Link href="/" className="auth-back">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
        Back to website
      </Link>
      </nav>
      <main className="auth-main">
        <div className="auth-card">
          <Link href="/" aria-label="SHIFTUP home" style={{ alignSelf: 'flex-start', display: 'inline-flex', minHeight: 44, alignItems: 'center' }}>
            <BrandLogo variant="horizontal" height={40} />
          </Link>
          <div className="auth-head">
            <h1 className="auth-title">{title}</h1>
            {subtitle ? <p className="auth-subtitle">{subtitle}</p> : null}
            {planLabel ? (
              <div className="auth-plan"><b>{planLabel}</b><span>Create your free account, then continue to Square UK checkout. Your plan unlocks instantly.</span></div>
            ) : null}
          </div>
          {children}
          {footer ? <p className="auth-footer">{footer}</p> : null}
        </div>
        <p className="auth-note">Free to start. Paid plans are month on month, cancel anytime.</p>
      </main>
    </div>
  );
}
