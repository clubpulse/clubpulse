import { Band, Cta, Eyebrow, Figure, H1, H2, Header, Lede, Note, SampleTag, TextLink } from '@/components/pillars/primitives';
import { Icon } from '@/components/pillars/icons';
import { SIGN_UP, WELLNESS_PRIVACY } from '../wording';
import { plansFor, gbp } from '../prices';
import { COACHES as C } from './copy';

export function CoachesPage() {
  const plans = plansFor('coach');
  return (
    <>
      <section id="top" data-hero="" className="pu-hero pu-hero-coaches" aria-labelledby="coaches-h1" style={{ background: 'linear-gradient(180deg,#101211,#0A1024)' }}>
        <div className="pl-wrap pu-hero-grid">
          <div>
            <Eyebrow>{C.hero.eyebrow}</Eyebrow>
            <H1 id="coaches-h1">{C.hero.title}</H1>
            <Lede>{C.hero.lede}</Lede>
            <div className="pl-actions"><Cta href={SIGN_UP}>{C.hero.primary}</Cta><a className="pl-textlink" href="#workflow" data-anchor="workflow">{C.hero.secondary}</a></div>
          </div>
          <Figure src={C.hero.photo} alt={C.hero.photoAlt} ratio="4 / 3" position="50% 50%" priority />
        </div>
      </section>

      <Band id="workflow" surface="ivory" space="lg" label="from-observation-to-development">
        <Header eyebrow={C.observe.eyebrow} title={C.observe.title} id="from-observation-to-development" intro={C.observe.intro} />
        <div className="pu-workspace" data-a-o="">
          <div className="pu-ws-side"><p className="pl-h4">Workspace</p><ul>{C.observe.nav.map((n) => <li key={n}>{n}</li>)}</ul></div>
          <div className="pu-ws-main">
            {C.observe.rows.map((r) => (
              <div key={r.title} className="pu-ws-row"><div><strong>{r.title}</strong><p style={{ margin: 0 }}>{r.meta}</p></div><span className="pu-tag">{r.tag}</span></div>
            ))}
          </div>
        </div>
        <SampleTag>{C.observe.sample}</SampleTag>
      </Band>

      <Band id="feedback" surface="navy" space="md" label="provide-feedback-that-players-can-use">
        <div className="pl-split">
          <div className="pl-split-body"><Header eyebrow={C.feedback.eyebrow} title={C.feedback.title} id="provide-feedback-that-players-can-use" intro={C.feedback.intro} /></div>
          <div className="pu-panel" data-a-o="">
            <ul className="pu-list">{C.feedback.points.map((p) => <li key={p}><Icon name="check" size={20} /><span>{p}</span></li>)}</ul>
            <Note>{C.feedback.rule}</Note>
          </div>
        </div>
      </Band>

      <Band id="progress" surface="carbon" space="md" label="follow-your-players-progress">
        <div className="pu-cols">
          <div>
            <Header eyebrow={C.progress.eyebrow} title={C.progress.title} id="follow-your-players-progress" intro={C.progress.intro} />
            <ul className="pu-list" data-a-o="">{C.progress.points.map((p) => <li key={p}><Icon name="users" size={20} /><span>{p}</span></li>)}</ul>
          </div>
          <div className="pu-panel" data-a-o="">
            <h3 className="pl-h4">{C.progress.wellnessTitle}</h3>
            <p>{WELLNESS_PRIVACY.public}</p>
            <p>{WELLNESS_PRIVACY.coachNote}</p>
          </div>
        </div>
      </Band>

      <Band id="sessions" surface="forest" space="md" label="organise-your-coaching-sessions">
        <Header eyebrow={C.sessions.eyebrow} title={C.sessions.title} id="organise-your-coaching-sessions" intro={C.sessions.intro} />
        <ul className="pu-list" data-a-o="">{C.sessions.points.map((p) => <li key={p}><Icon name="list" size={20} /><span>{p}</span></li>)}</ul>
      </Band>

      <Band id="focused" surface="ivory" space="lg" label="keep-coaching-conversations-focused">
        <div className="pl-split">
          <div className="pl-split-body"><Header eyebrow={C.focused.eyebrow} title={C.focused.title} id="keep-coaching-conversations-focused" intro={C.focused.intro} /></div>
          <div data-a-o="">
            <div className="pu-panel-light">
              <p className="pu-kicker">{C.focused.noteHead}</p>
              <p><strong>{C.focused.note}</strong></p>
              <p>{C.focused.after}</p>
            </div>
            <SampleTag>{C.focused.exampleLabel}</SampleTag>
          </div>
        </div>
      </Band>

      <Band id="responsibilities" surface="navy" space="md" label="professional-coaching-responsibilities">
        <Header eyebrow={C.responsibilities.eyebrow} title={C.responsibilities.title} id="professional-coaching-responsibilities" intro={C.responsibilities.intro} />
        <ul className="pl-three" data-a-o="">
          {C.responsibilities.items.map((i) => <li key={i.title} className="pu-panel"><h3 className="pl-h3">{i.title}</h3><p>{i.text}</p></li>)}
        </ul>
        <div className="pl-actions"><TextLink href="/safeguarding">{C.responsibilities.link}</TextLink></div>
      </Band>

      <Band id="membership" surface="carbon" space="md" label="memberships-for-cricket-coaches">
        <Header eyebrow={C.membership.eyebrow} title={C.membership.title} id="memberships-for-cricket-coaches" intro={C.membership.intro} />
        <ul className="pl-chips" data-a-o="">
          <li>Coach Free {gbp(0)}</li>
          {plans.map((p) => <li key={p.key}>{p.label} {gbp(p.pence)} a month</li>)}
        </ul>
        <div className="pl-actions"><Cta href="/pricing?role=coaches">{C.membership.button}</Cta></div>
        <Note>{C.membership.note}</Note>
      </Band>

      <Band id="start" surface="ivory" space="lg" label="bring-shiftup-to-your-coaching">
        <div className="pl-cta-block">
          <H2 id="bring-shiftup-to-your-coaching">{C.cta.title}</H2>
          <Lede max={52}>{C.cta.text}</Lede>
          <Cta href={SIGN_UP} tone="ink">{C.hero.primary}</Cta>
        </div>
      </Band>
    </>
  );
}
