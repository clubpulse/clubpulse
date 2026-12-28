import { Band, Cta, Eyebrow, Figure, H1, H2, Header, Lede, Note, TextLink } from '@/components/pillars/primitives';
import { Icon } from '@/components/pillars/icons';
import { SIGN_UP } from '../wording';
import { plansFor, gbp } from '../prices';
import { PARENTS as C } from './copy';

export function ParentsPage() {
  const pass = plansFor('parent')[0];
  return (
    <>
      <section id="top" data-hero="" className="pu-hero pu-ivory-hero" aria-labelledby="parents-h1">
        <div className="pl-wrap pu-hero-grid">
          <div>
            <Eyebrow>{C.hero.eyebrow}</Eyebrow>
            <H1 id="parents-h1">{C.hero.title}</H1>
            <Lede>{C.hero.lede}</Lede>
            <div className="pl-actions"><Cta href={SIGN_UP} tone="ink">{C.hero.primary}</Cta><a className="pl-textlink" href="#role" data-anchor="role">{C.hero.secondary}</a></div>
          </div>
          <Figure src={C.hero.photo} alt={C.hero.photoAlt} ratio="4 / 3" position="50% 50%" priority />
        </div>
      </section>

      <Band id="role" surface="ivory" space="lg" label="understand-your-role">
        <Header eyebrow={C.role.eyebrow} title={C.role.title} id="understand-your-role" intro={C.role.intro} />
        <ol className="pu-rows" data-a-o="">
          {C.role.items.map((i) => <li key={i.title}><h3>{i.title}</h3><p>{i.text}</p></li>)}
        </ol>
      </Band>

      <Band id="progress" surface="navy" space="md" label="follow-their-cricket-development">
        <div className="pu-cols">
          <Header eyebrow={C.follow.eyebrow} title={C.follow.title} id="follow-their-cricket-development" intro={C.follow.intro} />
          <ul className="pu-list" data-a-o="">{C.follow.points.map((p) => <li key={p}><Icon name="review" size={20} /><span>{p}</span></li>)}</ul>
        </div>
      </Band>

      <Band id="approvals" surface="ivory" space="md" label="manage-account-approvals">
        <div className="pu-cols">
          <Header eyebrow={C.approvals.eyebrow} title={C.approvals.title} id="manage-account-approvals" intro={C.approvals.intro} />
          <ul className="pu-list" data-a-o="">{C.approvals.points.map((p) => <li key={p}><Icon name="check" size={20} /><span>{p}</span></li>)}</ul>
        </div>
      </Band>

      <Band id="shared" surface="forest" space="md" label="understand-what-information-is-shared">
        <Header eyebrow={C.shared.eyebrow} title={C.shared.title} id="understand-what-information-is-shared" intro={C.shared.intro} />
        <div className="pu-cols" data-a-o="">
          <div className="pu-panel"><h3 className="pl-h4">{C.shared.seeTitle}</h3><ul className="pu-list">{C.shared.see.map((s) => <li key={s}><Icon name="review" size={20} /><span>{s}</span></li>)}</ul></div>
          <div className="pu-panel"><h3 className="pl-h4">{C.shared.privateTitle}</h3><ul className="pu-list">{C.shared.private.map((s) => <li key={s}><Icon name="lock" size={20} /><span>{s}</span></li>)}</ul></div>
        </div>
        <Note>{C.shared.note}</Note>
      </Band>

      <Band id="safeguarding" surface="ivory" space="lg" label="safeguarding-at-every-level-of-cricket">
        <Header eyebrow={C.safeguarding.eyebrow} title={C.safeguarding.title} id="safeguarding-at-every-level-of-cricket" intro={C.safeguarding.intro} />
        <ul className="pu-list" data-a-o="">{C.safeguarding.points.map((p) => <li key={p}><Icon name="shield" size={20} /><span>{p}</span></li>)}</ul>
        <div className="pl-actions"><TextLink href="/safeguarding">{C.safeguarding.link}</TextLink></div>
      </Band>

      <Band id="membership" surface="navy" space="md" label="parent-memberships">
        <Header eyebrow={C.membership.eyebrow} title={C.membership.title} id="parent-memberships" intro={C.membership.intro} />
        <ul className="pu-plans" data-a-o="">
          <li className="pu-plan"><h3>{C.membership.freeName}</h3><span className="pu-price">{gbp(0)}</span><p>{C.membership.freeText}</p></li>
          <li className="pu-plan"><h3>{C.membership.passName}</h3><span className="pu-price">{gbp(pass.pence)} <small>a month</small></span><p>{C.membership.passText}</p></li>
        </ul>
        <div className="pl-actions"><Cta href="/pricing?role=parents">{C.membership.button}</Cta></div>
      </Band>

      <Band id="start" surface="ivory" space="lg" label="support-their-next-step-in-cricket">
        <div className="pl-cta-block">
          <H2 id="support-their-next-step-in-cricket">{C.cta.title}</H2>
          <Lede max={52}>{C.cta.text}</Lede>
          <Cta href={SIGN_UP} tone="ink">{C.hero.primary}</Cta>
        </div>
      </Band>
    </>
  );
}
