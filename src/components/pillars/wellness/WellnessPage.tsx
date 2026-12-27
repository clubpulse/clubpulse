import { W, ROUTINE_BLOCKS } from '@/lib/wellness/v1';
import { Band, Cta, Eyebrow, Figure, H1, H2, Header, Lede, Note, SampleTag } from '../primitives';
import { Icon, type IconName } from '../icons';
import { Tabs } from '../Tabs';
import { WELLNESS as C } from './copy';

export function WellnessPage() {
  const web = W.overview.checkins;
  const blocks = ROUTINE_BLOCKS.slice(0, 5);
  return (
    <>
      <section id="top" data-hero="" className="pl-hero pl-hero-wellness" aria-labelledby="wellness-h1">
        <div className="pl-wrap pl-hero-grid">
          <div className="pl-hero-copy">
            <Eyebrow>{C.hero.eyebrow}</Eyebrow>
            <H1 id="wellness-h1">{C.hero.title}</H1>
            <Lede>{C.hero.lede}</Lede>
            <div className="pl-actions"><Cta href="/auth/sign-up" tone="ink">{C.hero.primary}</Cta></div>
          </div>
          <div className="pl-hero-media"><Figure src={C.hero.photo} alt={C.hero.photoAlt} ratio="4 / 5" position="50% 50%" priority /></div>
        </div>
      </section>

      <Band id="readiness" surface="navy" space="lg" label="understand-your-training-readiness">
        <Header eyebrow={C.readiness.eyebrow} title={C.readiness.title} id="understand-your-training-readiness" intro={C.readiness.intro} />
        <div data-a-o="">
          <Tabs
            label="Check-in format"
            tabs={[
              {
                id: C.readiness.native.id, label: C.readiness.native.label,
                panel: (
                  <div className="pl-checkin">
                    <p className="pl-lead2">{C.readiness.native.lead}</p>
                    {C.readiness.native.rows.map((r) => (
                      <div key={r.label} className="pl-checkrow"><h3 className="pl-h4">{r.label}</h3><ul className="pl-chips">{r.options.map((o) => <li key={o}>{o}</li>)}</ul></div>
                    ))}
                    <p>{C.readiness.native.after}</p>
                  </div>
                ),
              },
              {
                id: C.readiness.web.id, label: C.readiness.web.label,
                panel: (
                  <div className="pl-checkin">
                    <p className="pl-lead2">{C.readiness.web.lead}</p>
                    {web.map((r) => (
                      <div key={r.key} className="pl-checkrow"><h3 className="pl-h4">{r.label}</h3><p className="pl-scale">1 {r.low} <span aria-hidden="true">to</span><span className="pl-sr-only">to</span> 5 {r.high}</p></div>
                    ))}
                    <p>{C.readiness.web.after}</p>
                  </div>
                ),
              },
            ]}
          />
          <SampleTag>{C.readiness.sample}</SampleTag>
        </div>
      </Band>

      <Band id="more" surface="ivory" space="lg" label="training-is-more-than-time-in-the-nets">
        <Header eyebrow={C.more.eyebrow} title={C.more.title} id="training-is-more-than-time-in-the-nets" intro={C.more.intro} />
        <ul className="pl-two pl-more" data-a-o="">
          {C.more.items.map((i) => (
            <li key={i.title} className="pl-card-light">
              <span className="pl-rail-icon"><Icon name={i.icon as IconName} size={24} /></span>
              <h3 className="pl-h3">{i.title}</h3>
              <p>{i.text}</p>
            </li>
          ))}
        </ul>
        <div className="pl-routine" data-a-o="">
          <h3 className="pl-h4">Part of a routine</h3>
          <ol>{blocks.map((b) => <li key={b.id}><strong>{b.title}</strong> <span>{b.note}</span></li>)}</ol>
        </div>
      </Band>

      <Band id="reflect" surface="navy" space="md" label="reflect-on-your-training-and-recovery">
        <div className="pl-split">
          <div className="pl-split-body"><Header eyebrow={C.reflect.eyebrow} title={C.reflect.title} id="reflect-on-your-training-and-recovery" intro={C.reflect.intro} /><Note>{C.reflect.note}</Note></div>
          <ul className="pl-recovery" data-a-o="">
            <li><Icon name="moon" size={22} /><div><h3 className="pl-h4">Sleep</h3><p>{W.recovery.sleep}</p></div></li>
            <li><Icon name="drop" size={22} /><div><h3 className="pl-h4">Hydration</h3><p>{W.recovery.hydration}</p></div></li>
            <li><Icon name="record" size={22} /><div><h3 className="pl-h4">Cool-down</h3><p>{W.recovery.coolDown}</p></div></li>
          </ul>
        </div>
      </Band>

      <Band id="privacy" surface="ivory" space="lg" label="your-wellbeing-your-privacy">
        <div className="pl-privacy">
          <span className="pl-rail-icon"><Icon name="lock" size={28} /></span>
          <Header eyebrow={C.privacy.eyebrow} title={C.privacy.title} id="your-wellbeing-your-privacy" />
          {C.privacy.lines.map((l) => <p key={l} className="pl-lead2" data-a-o="">{l}</p>)}
          <Note tone="light">{C.privacy.disclaimer}</Note>
        </div>
      </Band>

      <Band id="informed" surface="navy" space="md" label="make-informed-training-decisions">
        <div className="pl-split">
          <div className="pl-split-body"><Header eyebrow={C.informed.eyebrow} title={C.informed.title} id="make-informed-training-decisions" intro={C.informed.intro} /></div>
          <div className="pl-card-dark" data-a-o="">
            <h3 className="pl-h4">{C.informed.notTitle}</h3>
            <ul className="pl-checks">{C.informed.not.map((n) => <li key={n}><Icon name="shield" size={20} /><span>{n}</span></li>)}</ul>
          </div>
        </div>
      </Band>

      <Band id="start" surface="ivory" space="lg" label="build-better-training-habits">
        <div className="pl-cta-block">
          <H2 id="build-better-training-habits">{C.habits.title}</H2>
          <Lede max={52}>{C.habits.text}</Lede>
          <Cta href="/auth/sign-up" tone="ink">{C.habits.button}</Cta>
        </div>
      </Band>
    </>
  );
}
