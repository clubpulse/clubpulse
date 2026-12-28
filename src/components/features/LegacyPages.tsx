/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
// About, Our story, Contact, For clubs, For players and the Scores explainer in the Performance Editorial language.
// Copy is carried over from the existing pages. The contact form keeps its fields, validation, captcha and submission unchanged.
import { useState } from 'react';
import Link from 'next/link';
import { CLUB_SIZES, NEEDS } from '@/lib/enquiries/logic';
import { useCaptcha } from '@/components/auth/Captcha';
import { FeatureShell, type FxMotion } from './FeatureShell';
import { Arrow, Eyebrow } from './parts';

const intro: FxMotion = ({ gsap }) => {
  gsap.from('.lg-hero .fx-h1, .lg-hero .fx-lede, .lg-hero .an-ctas', { y: 30, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', delay: 0.15 });
  gsap.utils.toArray('.lg-rise').forEach((el: any) => gsap.from(el.children, { y: 32, opacity: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 82%' } }));
};
const statsMotion: FxMotion = (c) => {
  intro(c);
  c.gsap.utils.toArray('.lg-stat strong').forEach((el: HTMLElement) => c.gsap.from(el, { opacity: 0, y: 24, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
};

const Close = ({ title, text, href = '/contact', label = 'Talk to us', second }: { title: string; text?: string; href?: string; label?: string; second?: [string, string] }) => (
  <section className="fx-s fx-dark" data-in-view="0.5">
    <div className="fx-cta">
      <div><h2 className="fx-h2" data-a-h="">{title}</h2>{text && <p className="fx-lede" style={{ marginTop: 24 }}>{text}</p>}</div>
      <div className="an-ctas" style={{ marginTop: 0 }}><Link className="fx-btn" href={href}>{label}<Arrow /></Link>{second && <Link className="fx-link" href={second[1]}>{second[0]}</Link>}</div>
    </div>
  </section>
);

const BELIEFS = [
  ['Cricket first', 'Before we build anything we ask one thing: does it make playing or running cricket easier? If not, it waits.'],
  ['Small clubs first', 'We build for the club with 40 members and one person running the admin, not for the county academies that already have full-time staff.'],
  ['Listening to clubs', 'We are talking to clubs now, and what they tell us decides what we build next.'],
  ['Actually useful', 'If a feature does not save someone some time, it does not ship.'],
  ['Privacy by default', 'Your club\u2019s data belongs to your club. We do not sell it.'],
  ['Plain pricing', 'Club plans from \u00a329.99 a month, set up with you. Players start on Free (\u00a30).'],
];

export function AboutPage() {
  return (
    <FeatureShell current="about" tone="about" motion={intro}>
      <section className="fx-s fx-dark lg-hero" data-hero="">
        <Eyebrow>About SHIFTUP</Eyebrow>
        <h1 className="fx-h1" data-a-h="">Made by people who play on Saturdays.</h1>
        <p className="fx-lede" style={{ marginTop: 28 }}>SHIFTUP gives every player four pillars to get better with: Player Analysis, Community, Wellness and Academy. Clubs get a dashboard to look after all four for their players. Scores are earned by taking part.</p>
        <div className="an-ctas"><Link className="fx-btn" href="/our-story">Read our story<Arrow /></Link></div>
      </section>
      <section className="fx-s fx-ivory">
        <h2 className="fx-h2" data-a-h="">What we believe</h2>
        <div className="lg-list lg-rise">
          {BELIEFS.map(([h, b], i) => (<article key={h}><span className="n">0{i + 1}</span><h3 className="fx-h3">{h}</h3><p className="fx-body">{b}</p></article>))}
        </div>
      </section>
      <Close title="Want SHIFTUP at your club?" text="We set clubs up one at a time. Tell us how yours runs today and we will show you how SHIFTUP would fit." second={['See the four pillars', '/for-players']} />
    </FeatureShell>
  );
}

export function OurStoryPage() {
  const stats = [['Now', 'In development, and starting to contact clubs'], ['4', 'Player pillars: Analysis, Community, Wellness, Academy'], ['500', 'Scores equal \u00a31'], ['From \u00a30', 'Player plans, starting on Free']];
  return (
    <FeatureShell current="about" tone="story" motion={statsMotion}>
      <section className="fx-s fx-dark lg-hero" data-hero="">
        <Eyebrow>Our story</Eyebrow>
        <h1 className="fx-h1" data-a-h="">It started with one club&apos;s Saturdays.</h1>
        <p className="fx-lede" style={{ marginTop: 28 }}>We set out to fix the admin at our own club. Along the way we noticed the players needed something too. That part became SHIFTUP.</p>
      </section>
      <section className="fx-s fx-ivory">
        <div className="lg-chapters lg-rise">
          <article><span className="n">01</span><h2 className="fx-h3">The problem every club knows</h2><p className="fx-body">Availability lives in a spreadsheet, the squad in a WhatsApp thread, the scores in a scorebook and the subs in somebody&apos;s bank account. Keeping all four going falls on one or two people.</p><p className="fx-body">We lived this every weekend. The admin was taking the fun out of it.</p></article>
          <article><span className="n">02</span><h2 className="fx-h3">Where SHIFTUP came from</h2><p className="fx-body">The match-day admin became its own tool. SHIFTUP is the part for players, and for the clubs that want to look after them.</p><p className="fx-body">Coach AI came when we noticed players were already filming their nets sessions, with nobody to say what to fix. Scores came from wanting to reward the people who turn up every week, not only the ones who score runs.</p></article>
          <article><span className="n">03</span><h2 className="fx-h3">From one club to many</h2><p className="fx-body">SHIFTUP began as an internal tool for one club. We have started contacting other clubs about setting it up with them. Tea, banter and arguing about the batting order stay with the club.</p><p className="fx-body">Every player at the club should have a way to get better, whichever XI they play in.</p></article>
        </div>
      </section>
      <section className="fx-s fx-forest">
        <Eyebrow>In development</Eyebrow>
        <h2 className="fx-h2" data-a-h="">Starting to contact clubs</h2>
        <p className="fx-lede" style={{ marginTop: 20 }}>SHIFTUP is in development. We have started contacting clubs, and we set them up one at a time.</p>
        <div className="lg-stats lg-rise">{stats.map(([v, d]) => (<div className="lg-stat" key={v}><strong>{v}</strong><span>{d}</span></div>))}</div>
      </section>
      <Close title="Want SHIFTUP at your club?" text="We set clubs up one at a time. Tell us how yours runs today and we will show you how SHIFTUP would fit." second={['See the four pillars', '/for-players']} />
    </FeatureShell>
  );
}

/* ---------- Contact: form logic is the existing logic, unchanged ---------- */
export function ContactPage() {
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
  const steps = [['You tell us what you need.', 'Your club, its size, and what you want SHIFTUP to do.'], ['We talk it through.', 'A short call to confirm your requirements and show you the platform.'], ['We agree a plan.', 'What is included, the price and the period, set out in a simple agreement.'], ['We set it up for your club.', 'Built around what you asked for, with help while you get going.']];
  return (
    <FeatureShell current="contact" tone="contact" motion={intro}>
      <section className="fx-s fx-dark ct-wrap lg-hero" data-hero="">
        <div>
          <Eyebrow>Get in touch</Eyebrow>
          <h1 className="fx-h1" data-a-h="">Bring SHIFTUP to your club</h1>
          <p className="fx-lede" style={{ marginTop: 28 }}>Club plans from £29.99 a month, set up under an agreement rather than bought online. Tell us what your club needs, we confirm the plan and a fixed term with you, and we set the platform up to match.</p>
          <dl className="ct-meta">
            <div><dt>Email</dt><dd>hello@shiftup.club</dd><dd className="s">We respond within 2 working days</dd></div>
            <div><dt>Status</dt><dd>In development</dd><dd className="s">Now starting to contact clubs</dd></div>
          </dl>
          <h2 className="fx-note" style={{ marginTop: 40 }}>How onboarding works</h2>
          <ol className="ct-steps">{steps.map(([b, t], i) => (<li key={b}><span>{i + 1}</span><p><strong>{b}</strong> {t}</p></li>))}</ol>
        </div>
        <div className="ct-card">
          {submitted ? (
            <div role="status"><h2 className="fx-h3">We&apos;ve got your message</h2><p className="fx-body" style={{ marginTop: 14 }}>Thanks for getting in touch. We&apos;ll reply within 2 working days to arrange a call and confirm what your club needs.</p></div>
          ) : (
            <form onSubmit={handleSubmit}>
              <h2 className="fx-h3">Tell us what your club needs</h2>
              <p className="fx-body" style={{ margin: '10px 0 24px' }}>Takes about 2 minutes. No obligation, and nothing to pay on this site.</p>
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
              {error && <p role="alert" className="ct-err">{error}</p>}
              {captcha.widget}
              <button type="submit" className="fx-btn ct-submit" disabled={sending} style={sending ? { opacity: 0.6 } : undefined}>{sending ? 'Sending…' : 'Send'}<Arrow /></button>
            </form>
          )}
        </div>
      </section>
    </FeatureShell>
  );
}
