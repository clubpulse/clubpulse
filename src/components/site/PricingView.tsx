'use client';

import Link from 'next/link';
import { OrderBreakdown } from '@/components/payments/OrderBreakdown';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PRICING, type PriceCard } from '@/lib/marketing/site-content';
import { useCaptcha } from '@/components/auth/Captcha';

const ROLES = [['players', 'Players'], ['coaches', 'Coaches'], ['parents', 'Parents']] as const;
type RoleKey = (typeof ROLES)[number][0];

// Plan slug sent to /auth/sign-up?plan=. Matches parsePlanSlug in src/lib/payments/plans.ts.
export function slugFor(role: RoleKey, c: PriceCard): string | null {
  if (c.tier === 'free') return null;
  const n = c.name.toLowerCase();
  if (role === 'players') return n; // pro | elite | legend
  if (role === 'coaches') return n.includes('academy') ? 'coach-academy' : 'coach-pro';
  return 'parent-pass';
}
const pence = (p: string) => Math.round(parseFloat(p.replace('£', '')) * 100);
const gbp = (n: number) => `£${(n / 100).toFixed(2)}`;

export function PricingView() {
  const router = useRouter();
  const params = useSearchParams();
  const tab = params.get('tab') === 'clubs' ? 'clubs' : 'individuals';
  const [role, setRole] = useState<RoleKey>('players');
  const [member, setMember] = useState(false);
  const [open, setOpen] = useState(false);

  // Opening /pricing?tab=clubs from the Home hero starts at the top of the page.
  useEffect(() => { window.scrollTo({ top: 0 }); }, [tab]);
  const setTab = (t: 'individuals' | 'clubs') => router.replace(t === 'clubs' ? '/pricing?tab=clubs' : '/pricing', { scroll: false });

  const set = PRICING[role];
  return (
    <>
      <div className="su-tabs" role="tablist" aria-label="Pricing for" style={{ marginTop: 40 }}>
        <button role="tab" aria-selected={tab === 'individuals'} className="su-tab" onClick={() => setTab('individuals')}>Individuals</button>
        <button role="tab" aria-selected={tab === 'clubs'} className="su-tab" onClick={() => setTab('clubs')}>Clubs</button>
      </div>

      {tab === 'individuals' ? (
        <section style={{ marginTop: 32 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
            <div className="su-tabs" role="tablist" aria-label="Role">
              {ROLES.map(([k, l]) => (<button key={k} role="tab" aria-selected={role === k} className="su-tab" onClick={() => setRole(k)}>{l}</button>))}
            </div>
            <label className="su-keep" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minHeight: 44, cursor: 'pointer' }}>
              <input type="checkbox" checked={member} onChange={(e) => setMember(e.target.checked)} style={{ width: 20, height: 20, accentColor: '#C6FF1A' }} />
              <span style={{ fontWeight: 600 }}>Preview verified Club Member 20% saving</span>
            </label>
          </div>

          <div className="su-grid" style={{ marginTop: 24, gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${set.cols >= 4 ? 230 : 280}px), 1fr))` }}>
            {set.cards.map((c) => {
              const slug = slugFor(role, c);
              const base = pence(c.price);
              const showSaving = member && base > 0;
              const href = slug ? `/auth/sign-up?plan=${slug}` : '/auth/sign-up';
              return (
                <article key={c.name} className="su-card su-keep" style={{ background: c.bg, color: c.fg, border: c.border, boxShadow: c.shadow, display: 'flex', flexDirection: 'column', position: 'relative' }}>
                  {c.hasChip ? <span style={{ alignSelf: 'flex-start', fontSize: 10, fontWeight: 800, letterSpacing: '.08em', background: c.chipBg, color: c.chipFg, padding: '4px 10px', borderRadius: 999 }}>{c.chip}</span> : null}
                  <h3 style={{ fontSize: 22, marginTop: c.hasChip ? 12 : 0 }}>{c.name}</h3>
                  <div style={{ marginTop: 8 }}>
                    {showSaving ? <div style={{ textDecoration: 'line-through', color: c.muted, fontSize: 14 }}>{c.price}{c.per}</div> : null}
                    <span style={{ fontFamily: 'var(--font-syne)', fontWeight: 800, fontSize: 40 }}>{showSaving ? gbp(Math.round(base * 0.8)) : c.price}</span>{' '}
                    <span style={{ color: c.muted }}>{c.per}</span>
                  </div>
                  {showSaving ? <div style={{ marginTop: 10, color: c.fg }}><OrderBreakdown basePence={base} verifiedClubMember clubDiscountApplies tone={c.fg === '#0A1024' ? 'light' : 'dark'} /></div> : null}
                  <p style={{ color: c.muted, fontSize: 14, margin: '8px 0 16px' }}>{c.desc}</p>
                  <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10, flex: 1 }}>
                    {c.features.map((f) => (
                      <li key={f} style={{ display: 'flex', gap: 10, fontSize: 14, lineHeight: 1.45, textAlign: 'left' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={c.check} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', marginTop: 2 }}><path d="M5 12l5 5 9-10" /></svg>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link href={href} className="su-btn" style={{ marginTop: 20, background: c.btnBg, color: c.btnFg, borderColor: c.btnBorder }}>{c.cta}</Link>
                </article>
              );
            })}
          </div>
          <ul style={{ margin: '24px 0 0', padding: 0, listStyle: 'none', display: 'grid', gap: 6, color: 'rgba(255,255,255,.8)', fontSize: 14 }}>
            {set.foot.map((f) => (<li key={f}>{f}</li>))}
            {member ? <li>Preview only. The 20% club saving stacks with promo codes and Scores. At checkout the order is base price, minus 20% club, minus promo code, minus Scores (500 Scores = £1). The total never goes below £0.00.</li> : null}
          </ul>
          <p style={{ marginTop: 16, fontSize: 14, color: 'rgba(255,255,255,.8)' }}>Paid plans: create your free account first, then continue to Square UK checkout. Upgrades unlock instantly. Signed-in users go straight to checkout.</p>
        </section>
      ) : (
        <section style={{ marginTop: 32 }}>
          <div className="su-card" style={{ background: '#F0E2BE', color: '#0A1024', borderColor: '#F0E2BE' }}>
            <div className="su-eyebrow su-keep" style={{ color: '#0A1024' }}>Coming soon</div>
            <h2 className="su-h2 su-keep" style={{ marginTop: 10 }}>SHIFTUP Club Plans</h2>
            <div style={{ marginTop: 10, fontFamily: 'var(--font-syne)', fontWeight: 800, fontSize: 40 }}>From £29.99<span style={{ fontSize: 18 }}>/mo</span></div>
            <ul style={{ margin: '16px 0 0', padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
              {['Verified 20% member savings', 'Club safeguarding tools', 'Club admin tools'].map((f) => (<li key={f} style={{ display: 'flex', gap: 10, textAlign: 'left' }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D0112B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ marginTop: 3, flex: 'none' }}><path d="M5 12l5 5 9-10" /></svg>{f}</li>))}
            </ul>
            <button type="button" className="su-btn ink" style={{ marginTop: 24 }} onClick={() => setOpen(true)}>Register club interest</button>
          </div>
        </section>
      )}
      {open ? <EnquiryModal onClose={() => setOpen(false)} /> : null}
    </>
  );
}

const FIELD: React.CSSProperties = { width: '100%', minHeight: 48, padding: '0 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,.25)', background: '#0A1024', color: '#fff', font: 'inherit', boxSizing: 'border-box' };

export function EnquiryModal({ onClose }: { onClose: () => void }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  const first = useRef<HTMLInputElement>(null);
  const captcha = useCaptcha();
  useEffect(() => {
    first.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (captcha.required && !captcha.token) { setError('Please complete the check first.'); return; }
    setState('sending');
    const body = { ...Object.fromEntries(new FormData(e.currentTarget).entries()), captchaToken: captcha.token ?? undefined };
    try {
      const res = await fetch('/api/club-enquiries', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setError(j.error ?? 'Something went wrong. Please try again.'); setState('idle'); captcha.reset(); return; }
      setState('done');
    } catch { setError('Could not send. Check your connection and try again.'); setState('idle'); }
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="enq-title" style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(10,16,36,.8)', display: 'grid', placeItems: 'center', padding: 16, overflowY: 'auto' }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="su-card" style={{ width: 'min(100%, 520px)', background: '#121A36' }}>
        {state === 'done' ? (
          <div className="su-keep">
            <h2 id="enq-title" style={{ fontSize: 28 }}>Thank you.</h2>
            <p style={{ color: 'rgba(255,255,255,.85)', lineHeight: 1.55 }}>We have your details and will be in touch at the email you gave as soon as Club Plans open.</p>
            <button type="button" className="su-btn lime" onClick={onClose}>Close</button>
          </div>
        ) : (
          <form onSubmit={submit} className="su-keep" style={{ display: 'grid', gap: 14 }} noValidate>
            <h2 id="enq-title" style={{ fontSize: 28 }}>Register club interest</h2>
            <p style={{ margin: 0, color: 'rgba(255,255,255,.8)', fontSize: 14 }}>Club Plans are coming soon. Tell us about your club and we will contact you first.</p>
            {/* Hidden spam trap. Real people never see or fill this. */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1 }} />
            {([['club_name', 'Club Name', 'text', 'organization'], ['contact_name', 'Contact Name', 'text', 'name'], ['role', 'Role at the club', 'text', 'organization-title'], ['email', 'Email', 'email', 'email'], ['phone', 'Phone', 'tel', 'tel']] as const).map(([n, l, t, ac], i) => (
              <label key={n} style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>{l}
                <input ref={i === 0 ? first : undefined} name={n} type={t} autoComplete={ac} required style={FIELD} />
              </label>
            ))}
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>Approximate Club Size
              <select name="club_size" required defaultValue="" style={FIELD}>
                <option value="" disabled>Choose one</option>
                {['Under 50 members', '50 to 150 members', '150 to 400 members', 'Over 400 members'].map((o) => (<option key={o}>{o}</option>))}
              </select>
            </label>
            {captcha.widget}
            {error ? <p role="alert" style={{ margin: 0, color: '#F8509A', fontSize: 14 }}>{error}</p> : null}
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="su-btn lime" disabled={state === 'sending'}>{state === 'sending' ? 'Sending' : 'Register interest'}</button>
              <button type="button" className="su-btn ghost" onClick={onClose}>Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
