'use client';
import { useState } from 'react';
import { CLUB_SIZES, NEEDS } from '@/lib/enquiries/logic';
import { useCaptcha } from '@/components/auth/Captcha';
import { Band, Wrap, Display, Eyebrow, Lede, Crease } from '../..';
import './system.css';

// Form fields, validation, honeypot, captcha and the /api/enquiries submission are the existing logic, unchanged. Only the presentation is new.
const STEPS: Array<[string, string]> = [['You tell us what you need.', 'Your club, its size, and what you want SHIFTUP to do.'], ['We talk it through.', 'A short call to confirm your requirements and show you the platform.'], ['We agree a plan.', 'What is included, the price and the period, set out in a simple agreement.'], ['We set it up for your club.', 'Built around what you asked for, with help while you get going.']];

export function ContactView() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', club: '', role: '', members: '', message: '', website: '' });
  const [needs, setNeeds] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const captcha = useCaptcha();
  const toggleNeed = (value: string) => setNeeds((list) => (list.includes(value) ? list.filter((n) => n !== value) : [...list, value]));
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (needs.length === 0 && form.message.trim().length < 10) { setError('Tick what you need, or tell us a little in the message.'); return; }
    if (captcha.required && !captcha.token) { setError('Please complete the check first.'); return; }
    setSending(true);
    try {
      const response = await fetch('/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, needs, captchaToken: captcha.token }) });
      if (!response.ok) { const data = (await response.json().catch(() => null)) as { error?: string } | null; throw new Error(data?.error ?? 'Something went wrong.'); }
      setSubmitted(true);
    } catch (err) {
      setError(`${err instanceof Error ? err.message : 'Something went wrong.'} You can also email hello@shiftup.club.`);
    } finally { setSending(false); captcha.reset(); }
  }
  return (
    <>
      <Band tone="carbon" pad="none" className="pg-hero">
        <Crease slice className="pg-hero-art" stroke="rgba(245,244,239,.4)" />
        <Wrap>
          <Eyebrow>Get in touch</Eyebrow>
          <div className="pg-head">
            <Display as="h1" size="l">Bring SHIFTUP to your club</Display>
            <Lede>Club plans from £29.99 a month, set up under an agreement rather than bought online. Tell us what your club needs, we confirm the plan and a fixed term with you, and we set the platform up to match.</Lede>
          </div>
        </Wrap>
      </Band>
      <Band tone="graphite" pad="m">
        <Wrap>
          <div className="pg-contact">
            <div>
              <Eyebrow>How onboarding works</Eyebrow>
              <ol className="pg-steps">{STEPS.map(([b, t]) => (<li key={b}><b>{b}</b><span>{t}</span></li>))}</ol>
              <dl className="pg-meta">
                <div><dt>Email</dt><dd><a href="mailto:hello@shiftup.club" className="pub-link">hello@shiftup.club</a></dd><dd className="s">We respond within 2 working days</dd></div>
                <div><dt>Status</dt><dd>In development</dd><dd className="s">Now starting to contact clubs</dd></div>
              </dl>
            </div>
            <div className="pg-form">
              {submitted ? (
                <div role="status"><h2>We&apos;ve got your message</h2><p className="pg-form-sub">Thanks for getting in touch. We&apos;ll reply within 2 working days to arrange a call and confirm what your club needs.</p></div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <h2>Tell us what your club needs</h2>
                  <p className="pg-form-sub">Takes about 2 minutes. No obligation, and nothing to pay on this site.</p>
                  <div className="field-row">
                    <div className="field"><label htmlFor="name">Your name</label><input id="name" type="text" placeholder="Joe Root" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required /></div>
                    <div className="field"><label htmlFor="email">Email address</label><input id="email" type="email" placeholder="joe@yourclub.co.uk" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required /></div>
                  </div>
                  <div className="field"><label htmlFor="club">Club name</label><input id="club" type="text" placeholder="Your Cricket Club" value={form.club} onChange={(e) => setForm((f) => ({ ...f, club: e.target.value }))} required /></div>
                  <div className="field"><label htmlFor="role">Your role at the club</label>
                    <select id="role" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} required>
                      <option value="">Select a role…</option><option value="chairman">Chairman / President</option><option value="secretary">Secretary</option><option value="treasurer">Treasurer</option><option value="captain">Captain / Vice-captain</option><option value="coach">Coach</option><option value="player">Player</option><option value="other">Other</option>
                    </select></div>
                  <div className="field"><label htmlFor="members">Size of the club</label>
                    <select id="members" value={form.members} onChange={(e) => setForm((f) => ({ ...f, members: e.target.value }))}><option value="">Choose…</option>{CLUB_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}</select></div>
                  <fieldset className="needs"><legend>What do you want SHIFTUP to do? Tick all that apply.</legend>
                    {NEEDS.map((need) => (<label key={need.value} className="need"><input type="checkbox" checked={needs.includes(need.value)} onChange={() => toggleNeed(need.value)} /><span>{need.label}</span></label>))}
                  </fieldset>
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))} style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} />
                  <div className="field"><label htmlFor="message">Anything else we should know?</label><textarea id="message" placeholder="How you run things today, what takes the most time, anything you would like built for your club…" value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} /></div>
                  {error && <p role="alert" className="pg-err">{error}</p>}
                  {captcha.widget}
                  <button type="submit" className="pub-btn pg-submit" disabled={sending}>{sending ? 'Sending…' : 'Send'}</button>
                </form>
              )}
            </div>
          </div>
        </Wrap>
      </Band>
    </>
  );
}
