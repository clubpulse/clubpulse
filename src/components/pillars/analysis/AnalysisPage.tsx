import { FILM_TIPS, GUIDE_ROWS, GUIDE_VIEWS } from '@/lib/analysis/film-guide';
import { Band, Cta, Figure, H1, H2, Header, Lede, MediaSlot, Eyebrow, Note, SampleTag, TextLink } from '../primitives';
import { Icon, type IconName } from '../icons';
import { Tabs } from '../Tabs';
import { ANALYSIS as C } from './copy';

/** Approved footage for the hero, when it exists. Left empty on purpose: the existing photograph is the fallback. */
const APPROVED_HERO_VIDEO: { src: string; type: string; caption?: string } | undefined = undefined;

const ROW_ICON: Record<string, IconName> = { person: 'frame', phone: 'steady', gauge: 'record', video: 'review' };

export function AnalysisPage() {
  return (
    <>
      <section id="top" data-hero="" className="pl-hero pl-hero-analysis" aria-labelledby="analysis-h1">
        <div className="pl-wrap pl-hero-grid">
          <div className="pl-hero-copy">
            <Eyebrow>{C.hero.eyebrow}</Eyebrow>
            <H1 id="analysis-h1">{C.hero.title}</H1>
            <Lede>{C.hero.lede}</Lede>
            <div className="pl-actions">
              <Cta href="/auth/sign-up">{C.hero.primary}</Cta>
              <TextLink href="#footage-to-feedback" anchor="footage-to-feedback">{C.hero.secondary}</TextLink>
            </div>
          </div>
          <div className="pl-hero-media pl-frame-marks">
            <MediaSlot poster={C.hero.photo} alt={C.hero.photoAlt} video={APPROVED_HERO_VIDEO} ratio="16 / 11" position="58% 40%" priority />
          </div>
        </div>
      </section>

      <Band id="process" surface="carbon" space="lg" label="footage-to-feedback">
        <Header eyebrow={C.process.eyebrow} title={C.process.title} id="footage-to-feedback" intro={C.process.intro} />
        <ol className="pl-rail pl-rail-4" data-a-o="">
          {C.process.steps.map((s, i) => (
            <li key={s.title} className="pl-rail-step">
              <span className="pl-rail-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <span className="pl-rail-icon"><Icon name={s.icon as IconName} size={26} /></span>
              <h3 className="pl-h3">{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
        <Note>{C.process.accuracy}</Note>
      </Band>

      <Band id="observations" surface="ivory" space="lg" label="know-what-to-work-on">
        <div className="pl-split">
          <div className="pl-split-media">
            <div className="pl-frame-marks">
              <Figure src={C.observations.photo} alt={C.observations.photoAlt} ratio="4 / 3" position="40% 50%" />
            </div>
            <SampleTag>{C.observations.sample}</SampleTag>
          </div>
          <div className="pl-split-body">
            <Header eyebrow={C.observations.eyebrow} title={C.observations.title} id="know-what-to-work-on" intro={C.observations.intro} />
            <p className="pl-listlead">{C.observations.listLead}</p>
            <Tabs
              label="Discipline"
              tabs={C.observations.disciplines.map((d) => ({
                id: d.id,
                label: d.label,
                panel: (
                  <div className="pl-obs">
                    {d.groups.map((g) => (
                      <div key={g.view}>
                        <h3 className="pl-h4">{g.view}</h3>
                        <ul className="pl-chips">{g.points.map((p) => <li key={p}>{p}</li>)}</ul>
                      </div>
                    ))}
                  </div>
                ),
              }))}
            />
          </div>
        </div>
      </Band>

      <Band id="footage" surface="navy" space="lg" label="get-the-right-footage">
        <div className="pl-split pl-split-flip">
          <div className="pl-split-body">
            <Header eyebrow={C.footage.eyebrow} title={C.footage.title} id="get-the-right-footage" intro={C.footage.lead} />
            <ul className="pl-checks" data-a-o="">
              {FILM_TIPS.map((t) => (
                <li key={t.id}>
                  <Icon name="check" size={20} />
                  <span>{t.text}{t.hints.length > 0 && <span className="pl-hint"> {t.hints.join(' ')}</span>}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="pl-split-media">
            <Figure src={C.footage.photo} alt={C.footage.photoAlt} ratio="4 / 5" position="50% 60%" />
          </div>
        </div>
        <h3 className="pl-h3 pl-subhead">{C.footage.viewsTitle}</h3>
        <div className="pl-views" data-a-o="">
          {GUIDE_VIEWS.map((v) => (
            <div key={v.id} className="pl-view">
              <h4 className="pl-h4">{v.title}</h4>
              <p>{v.line}</p>
            </div>
          ))}
        </div>
        <ul className="pl-rows" data-a-o="">
          {GUIDE_ROWS.map((r) => (
            <li key={r.id}>
              <span className="pl-rail-icon"><Icon name={ROW_ICON[r.icon]} size={22} /></span>
              <div><h4 className="pl-h4">{r.title}</h4><p>{r.line}</p></div>
            </li>
          ))}
        </ul>
      </Band>

      <Band id="compare" surface="carbon" space="md" label="compare-your-technique-over-time">
        <div className="pl-split">
          <div className="pl-split-body">
            <Header eyebrow={C.compare.eyebrow} title={C.compare.title} id="compare-your-technique-over-time" intro={C.compare.intro} />
            <Note>{C.compare.footer}</Note>
          </div>
          <div className="pl-split-media">
            <div className="pl-cols3" data-a-o="">
              {C.compare.columns.map((c) => (
                <div key={c.key} className={`pl-col pl-col-${c.key}`}>
                  <h3 className="pl-h4">{c.title}</h3>
                  <p>{c.note}</p>
                </div>
              ))}
            </div>
            <SampleTag>{C.compare.sample}</SampleTag>
          </div>
        </div>
      </Band>

      <Band id="roles" surface="ivory" space="md" label="analysis-for-players-and-coaches">
        <Header eyebrow={C.roles.eyebrow} title={C.roles.title} id="analysis-for-players-and-coaches" />
        <div className="pl-two" data-a-o="">
          {[C.roles.players, C.roles.coaches].map((r) => (
            <article key={r.title} className="pl-card-light">
              <h3 className="pl-h3">{r.title}</h3>
              <p>{r.text}</p>
              <TextLink href={r.href}>{r.link}</TextLink>
            </article>
          ))}
        </div>
      </Band>

      <Band id="start" surface="navy" space="lg" label="make-your-next-net-session-count">
        <div className="pl-cta-block">
          <H2 id="make-your-next-net-session-count">{C.cta.title}</H2>
          <Lede max={52}>{C.cta.text}</Lede>
          <Cta href="/auth/sign-up">{C.cta.button}</Cta>
        </div>
      </Band>
    </>
  );
}
