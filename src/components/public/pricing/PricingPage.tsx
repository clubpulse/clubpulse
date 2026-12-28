'use client';

import { useState } from 'react';
import { Band, Cta, Eyebrow, H1, Header, Lede, Note, TextLink } from '@/components/pillars/primitives';
import { Icon } from '@/components/pillars/icons';
import { Tabs } from '@/components/pillars/Tabs';
import { EnquiryModal } from '@/components/site/PricingView';
import { PLANS, planSlug, type PlanDef } from '@/lib/payments/plans';
import { SIGN_UP } from '../wording';
import { CLUB_PLAN_FROM, gbp } from '../prices';
import { PRICING as C, type RoleDef } from './copy';

type Col = { name: string; price: string; href: string | null; free: boolean };

function columns(r: RoleDef): Col[] {
  const paid = PLANS.filter((p: PlanDef) => p.role === r.role);
  return [{ name: r.freeName, price: gbp(0), href: SIGN_UP, free: true }, ...paid.map((p) => ({ name: p.label, price: gbp(p.pence), href: `${SIGN_UP}?plan=${planSlug(p)}`, free: false }))];
}

function Plans({ r }: { r: RoleDef }) {
  const cols = columns(r);
  return (
    <ul className="pu-plans">
      {cols.map((c) => (
        <li key={c.name} className="pu-plan">
          <h3>{c.name}</h3>
          <span className="pu-price">{c.price}{c.free ? null : <small> a month</small>}</span>
          <p>{c.free ? r.freeText : 'Billed month on month.'}</p>
          <Cta href={c.href ?? SIGN_UP} tone="ink">{c.free ? 'Start for free' : `Choose ${c.name}`}</Cta>
        </li>
      ))}
    </ul>
  );
}

function Compare({ r }: { r: RoleDef }) {
  const cols = columns(r);
  return (
    <>
      <div className="pu-table-wrap">
        <table className="pu-compare">
          <caption>{`${r.label}: ${C.comparison.caption}`}</caption>
          <thead>
            <tr><th scope="col">{C.comparison.feature}</th>{cols.map((c) => <th key={c.name} scope="col">{c.name}<br /><span>{c.price}{c.free ? '' : ' a month'}</span></th>)}</tr>
          </thead>
          <tbody>
            {r.shared.map((f) => (
              <tr key={f}><th scope="row">{f}</th>{cols.map((c) => <td key={c.name} className="pu-yes"><span className="pl-sr-only">{C.comparison.included}</span><span aria-hidden="true"><Icon name="check" size={18} /></span></td>)}</tr>
            ))}
            <tr><th scope="row">{C.comparison.paidRow}</th>{cols.map((c) => <td key={c.name}>{c.free ? 'None' : C.comparison.tbc}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <div className="pu-compare-cards">
        {cols.map((c) => (
          <section key={c.name} className="pu-compare-card" aria-label={c.name}>
            <h4>{c.name} {c.price}{c.free ? '' : ' a month'}</h4>
            <dl>
              {r.shared.map((f) => (<div key={f}><dt>{f}</dt><dd>{C.comparison.included}</dd></div>))}
              <div><dt>{C.comparison.paidRow}</dt><dd>{c.free ? 'None' : C.comparison.tbc}</dd></div>
            </dl>
          </section>
        ))}
      </div>
    </>
  );
}

export function PricingPage({ initialRole = 'players', clubsFirst = false }: { initialRole?: 'players' | 'coaches' | 'parents'; clubsFirst?: boolean }) {
  const [enquiry, setEnquiry] = useState(false);
  const idx = Math.max(0, C.roles.findIndex((r) => r.id === initialRole));
  const clubs = (
    <Band id="clubs" surface="forest" space="md" label="club-plans-are-coming">
      <div className="pu-cols">
        <Header eyebrow={C.clubs.eyebrow} title={C.clubs.title} id="club-plans-are-coming" intro={C.clubs.text} />
        <div className="pu-panel" data-a-o="">
          <p className="pu-kicker">{C.clubs.from}</p>
          <p><span className="pu-price">{CLUB_PLAN_FROM} <small>a month</small></span></p>
          <button type="button" className="pl-cta pl-cta-lime" onClick={() => setEnquiry(true)}>{C.clubs.cta}</button>
          <Note>{C.clubs.note}</Note>
        </div>
      </div>
    </Band>
  );
  const individuals = (
    <Band id="memberships" surface="ivory" space="lg" label="memberships">
      <h2 className="pl-sr-only" id="memberships">Memberships by role</h2>
      <div data-a-o="">
        <Tabs
          label="Choose your role"
          initial={idx}
          tabs={C.roles.map((r) => ({
            id: r.id, label: r.label,
            panel: (
              <>
                <Plans r={r} />
                <div className="pu-panel-light" style={{ marginTop: 24 }}><h3 className="pl-h4">{C.confirming.title}</h3><p>{C.confirming.text}</p></div>
                <div className="pu-compare-block" style={{ background: '#0A1024', color: '#fff', borderRadius: 14, padding: 20, marginTop: 8 }}><Compare r={r} /></div>
              </>
            ),
          }))}
        />
      </div>
    </Band>
  );
  return (
    <>
      <section id="top" data-hero="" className="pu-hero" aria-labelledby="pricing-h1">
        <div className="pl-wrap pu-hero-solo">
          <Eyebrow>{C.hero.eyebrow}</Eyebrow>
          <H1 id="pricing-h1">{C.hero.title}</H1>
          <Lede>{C.hero.lede}</Lede>
        </div>
      </section>
      {clubsFirst ? clubs : null}
      {individuals}
      <Band id="billing" surface="navy" space="md" label="how-billing-works">
        <Header eyebrow={C.billing.eyebrow} title={C.billing.title} id="how-billing-works" />
        <ul className="pu-list" data-a-o="">{C.billing.points.map((p) => <li key={p}><Icon name="check" size={20} /><span>{p}</span></li>)}</ul>
      </Band>
      {clubsFirst ? null : clubs}
      <Band id="help" surface="ivory" space="md" label="questions-about-memberships">
        <div className="pl-cta-block">
          <h2 className="pl-h2" id="questions-about-memberships" data-a-h="">{C.help.title}</h2>
          <Lede max={52}>{C.help.text}</Lede>
          <div className="pl-actions"><Cta href="/faq" tone="ink">{C.help.faq}</Cta><TextLink href="/contact">{C.help.contact}</TextLink></div>
        </div>
      </Band>
      {enquiry ? <EnquiryModal onClose={() => setEnquiry(false)} /> : null}
    </>
  );
}
