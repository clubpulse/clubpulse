import { Btn, Display, Eyebrow } from '@/components/public';
import { SUSite } from '@/components/v6/site-content';

type Card = { name: string; price: string; per: string; desc: string; tier: string; cta: string; chip?: string; features: string[] };

// Plans, prices, features, calls to action and footnotes are read from the existing plan data (SUSite.pricingFor),
// so this page cannot drift from /pricing. Presentation only. The role pages keep the existing destination, /auth/sign-up.
// "Recommended" and "Most popular" labels are not shown: nothing on the site supports them.
const SHOWN_TAGS: Record<string, string> = { FLAGSHIP: 'Top plan', 'ONE FLAT FEE': 'One flat fee' };

export function RolePlans({ role, title }: { role: 'players' | 'coaches' | 'parents'; title: string }) {
  const pr = SUSite.pricingFor(role) as { cards: Card[]; foot: string[] };
  return (
    <>
      <div className="rl-head">
        <Eyebrow>Plans</Eyebrow>
        <Display size="h2">{title}</Display>
      </div>
      <div className="rl-plans" data-n={pr.cards.length}>
        {pr.cards.map((c) => (
          <article className="rl-plan" key={c.name}>
            {c.chip && SHOWN_TAGS[c.chip] ? <span className="rl-tag">{SHOWN_TAGS[c.chip]}</span> : <span className="rl-tag" aria-hidden="true" style={{ visibility: 'hidden' }}>.</span>}
            <h3>{c.name}</h3>
            <div className="rl-price"><b>{c.price}</b><span>{c.per}</span></div>
            <p>{c.desc}</p>
            <ul>{c.features.map((f) => <li key={f}>{f}</li>)}</ul>
            <Btn href="/auth/sign-up" variant={c.tier === 'free' ? 'secondary' : 'primary'} arrow={false}>{c.cta}</Btn>
          </article>
        ))}
      </div>
      <ul className="rl-planfoot">{pr.foot.map((f) => <li key={f}>{f}</li>)}</ul>
    </>
  );
}
