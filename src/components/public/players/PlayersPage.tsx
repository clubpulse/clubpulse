import { Band, Cta, Eyebrow, Figure, H1, H2, Header, Lede, Note, SampleTag, TextLink } from '@/components/pillars/primitives';
import { Icon } from '@/components/pillars/icons';
import { SIGN_UP, WELLNESS_PRIVACY } from '../wording';
import { plansFor, gbp } from '../prices';
import { PLAYERS as C } from './copy';

export function PlayersPage() {
  const plans = plansFor('player');
  return (
    <>
      <section id="top" data-hero="" className="pu-hero pu-hero-players" aria-labelledby="players-h1">
        <div className="pl-wrap pu-hero-grid">
          <div>
            <Eyebrow>{C.hero.eyebrow}</Eyebrow>
            <H1 id="players-h1">{C.hero.title}</H1>
            <Lede>{C.hero.lede}</Lede>
            <div className="pl-actions"><Cta href={SIGN_UP}>{C.hero.primary}</Cta><a className="pl-textlink" href="#week" data-anchor="week">{C.hero.secondary}</a></div>
          </div>
          <Figure src={C.hero.photo} alt={C.hero.photoAlt} ratio="4 / 5" position="50% 40%" priority />
        </div>
      </section>

      <Band id="week" surface="ivory" space="lg" label="a-week-in-your-cricket-development">
        <Header eyebrow={C.week.eyebrow} title={C.week.title} id="a-week-in-your-cricket-development" intro={C.week.intro} />
        <ol className="pu-week" data-a-o="">
          {C.week.days.map((d) => (
            <li key={d.name} className="pu-day">
              <h3 className="pu-day-name">{d.name}</h3>
              <p className="pu-day-do">{d.title}</p>
              <p>{d.text}</p>
            </li>
          ))}
        </ol>
        <SampleTag>{C.week.sample}</SampleTag>
      </Band>

      <Band id="work-on" surface="navy" space="lg" label="understand-what-to-work-on">
        <div className="pl-split">
          <div className="pl-split-body">
            <Header eyebrow={C.workOn.eyebrow} title={C.workOn.title} id="understand-what-to-work-on" intro={C.workOn.intro} />
            <ul className="pu-list" data-a-o="">{C.workOn.points.map((p) => <li key={p}><Icon name="check" size={20} /><span>{p}</span></li>)}</ul>
            <Note>{C.workOn.accuracy}</Note>
            <div className="pl-actions"><TextLink href="/pillars/analysis">{C.workOn.link}</TextLink></div>
          </div>
          <div className="pl-split-media pl-frame-marks"><Figure src={C.workOn.photo} alt={C.workOn.photoAlt} ratio="4 / 3" position="50% 50%" /><SampleTag>{C.workOn.sample}</SampleTag></div>
        </div>
      </Band>

      <Band id="nets" surface="forest" space="md" label="take-your-learning-into-the-nets">
        <div className="pl-split pl-split-flip">
          <div className="pl-split-media"><Figure src={C.nets.photo} alt={C.nets.photoAlt} ratio="4 / 3" position="50% 60%" /></div>
          <div className="pl-split-body">
            <Header eyebrow={C.nets.eyebrow} title={C.nets.title} id="take-your-learning-into-the-nets" intro={C.nets.intro} />
            <ul className="pu-list" data-a-o="">{C.nets.points.map((p) => <li key={p}><Icon name="practise" size={20} /><span>{p}</span></li>)}</ul>
            <div className="pl-actions"><TextLink href="/pillars/academy">{C.nets.link}</TextLink></div>
          </div>
        </div>
      </Band>

      <Band id="develop" surface="carbon" space="md" label="see-how-your-game-develops">
        <Header eyebrow={C.develop.eyebrow} title={C.develop.title} id="see-how-your-game-develops" intro={C.develop.intro} />
        <ol className="pl-rail pl-rail-4" data-a-o="">
          {C.develop.steps.map((s, i) => (
            <li key={s.title} className="pl-rail-step"><span className="pl-rail-num" aria-hidden="true">{`0${i + 1}`}</span><span className="pl-rail-icon"><Icon name={s.icon} size={24} /></span><h3 className="pl-h3">{s.title}</h3><p>{s.text}</p></li>
          ))}
        </ol>
      </Band>

      <Band id="prepare" surface="ivory" space="lg" label="prepare-for-your-next-performance">
        <div className="pl-split">
          <div className="pl-split-body">
            <Header eyebrow={C.prepare.eyebrow} title={C.prepare.title} id="prepare-for-your-next-performance" intro={C.prepare.intro} />
            <div className="pl-actions"><TextLink href="/pillars/wellness">{C.prepare.link}</TextLink></div>
          </div>
          <div className="pu-panel-light" data-a-o="">
            <h3 className="pl-h4">{C.prepare.cardTitle}</h3>
            <ul className="pl-chips">{C.prepare.questions.map((q) => <li key={q}>{q}</li>)}</ul>
            <p>{C.prepare.after}</p>
            <p><strong>{WELLNESS_PRIVACY.public}</strong></p>
            <p className="pl-sample" style={{ marginTop: 6 }}>{C.prepare.disclaimer}</p>
          </div>
        </div>
      </Band>

      <Band id="membership" surface="navy" space="md" label="find-the-right-membership-for-your-cricket">
        <Header eyebrow={C.membership.eyebrow} title={C.membership.title} id="find-the-right-membership-for-your-cricket" intro={C.membership.intro} />
        <ul className="pl-chips" data-a-o="">
          <li>Free {gbp(0)}</li>
          {plans.map((p) => <li key={p.key}>{p.label} {gbp(p.pence)} a month</li>)}
        </ul>
        <div className="pl-actions"><Cta href="/pricing">{C.membership.button}</Cta></div>
        <Note>{C.membership.note}</Note>
      </Band>

      <Band id="start" surface="carbon" space="lg" label="make-your-next-session-count">
        <div className="pl-cta-block">
          <H2 id="make-your-next-session-count">{C.cta.title}</H2>
          <Lede max={52}>{C.cta.text}</Lede>
          <Cta href={SIGN_UP}>{C.hero.primary}</Cta>
        </div>
      </Band>
    </>
  );
}
