import { COACH_REVIEW_LESSON_IDS, TRACKS, getLesson } from '@/lib/academy/content';
import { PATHWAYS, TIER_LABEL, type Pathway } from '@/lib/academy/pathways';
import { Band, Cta, Eyebrow, Figure, H1, H2, Header, Lede, TextLink } from '../primitives';
import { Icon, type IconName } from '../icons';
import { ACADEMY as C } from './copy';

/** A pathway is shown only when none of its lessons is still waiting for a qualified coach's review. */
export function publicPathways(): Pathway[] {
  const held = new Set<string>(COACH_REVIEW_LESSON_IDS);
  return PATHWAYS.filter((p) => p.steps.every((s) => !held.has(s.lessonId)));
}

export function AcademyPage() {
  const pathways = publicPathways();
  const lesson = getLesson('skills-front-foot-drive');
  const stance = getLesson('skills-grip-stance');
  return (
    <>
      <section id="top" data-hero="" className="pl-hero pl-hero-academy" aria-labelledby="academy-h1">
        <div className="pl-wrap pl-hero-grid">
          <div className="pl-hero-copy">
            <Eyebrow>{C.hero.eyebrow}</Eyebrow>
            <H1 id="academy-h1">{C.hero.title}</H1>
            <Lede>{C.hero.lede}</Lede>
            <div className="pl-actions"><Cta href="/auth/sign-up">{C.hero.primary}</Cta></div>
          </div>
          <div className="pl-hero-media">
            <div className="pl-sheet" data-a-o="">
              <h2 className="pl-sheet-title">{C.hero.sheetTitle}</h2>
              <ul>
                {pathways.map((p) => (
                  <li key={p.key}>
                    <span className="pl-sheet-name">{p.title}</span>
                    <span className="pl-pips" aria-label={p.steps.map((s) => TIER_LABEL[s.tier]).join(', ')}>
                      {p.steps.map((s) => <span key={s.tier} className="pl-pip">{TIER_LABEL[s.tier]}</span>)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="pl-sheet-note">{C.hero.sheetNote}</p>
            </div>
            <Figure src={C.hero.photo} alt={C.hero.photoAlt} ratio="16 / 7" position="50% 60%" priority />
          </div>
        </div>
      </section>

      <Band id="fundamentals" surface="ivory" space="lg" label="develop-the-fundamentals">
        <Header eyebrow={C.fundamentals.eyebrow} title={C.fundamentals.title} id="develop-the-fundamentals" intro={C.fundamentals.intro} />
        <div className="pl-split pl-split-wide">
          <ul className="pl-tracks" data-a-o="">
            {TRACKS.map((t) => (
              <li key={t.key}>
                <h3 className="pl-h3">{t.title}</h3>
                <p>{t.blurb}</p>
              </li>
            ))}
          </ul>
          {lesson && (
            <article className="pl-lesson" data-a-o="" aria-labelledby="lesson-sample-title">
              <p className="pl-lesson-kicker">{C.fundamentals.lessonTitle} · {lesson.minutes} min</p>
              <h3 id="lesson-sample-title" className="pl-h3">{lesson.title}</h3>
              <p>{lesson.intro}</p>
              <ol className="pl-lesson-points">{lesson.points.map((p) => <li key={p}>{p}</li>)}</ol>
              <p className="pl-lesson-note">{C.fundamentals.lessonNote}</p>
            </article>
          )}
        </div>
      </Band>

      <Band id="progression" surface="navy" space="lg" label="your-training-progression">
        <Header eyebrow={C.progression.eyebrow} title={C.progression.title} id="your-training-progression" />
        <ol className="pl-ladder" data-a-o="">
          {C.progression.stages.map((s, i) => (
            <li key={s.title}>
              <span className="pl-rail-icon"><Icon name={s.icon as IconName} size={26} /></span>
              <span className="pl-rail-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="pl-h3">{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
        <p className="pl-lead2">{C.progression.pathwayLead}</p>
        <div className="pl-pathways" data-a-o="">
          {pathways.map((p) => (
            <article key={p.key} className="pl-pathway">
              <h3 className="pl-h3">{p.title}</h3>
              <p className="pl-pathway-blurb">{p.blurb}</p>
              <ol>
                {p.steps.map((s) => (
                  <li key={s.tier}><span className="pl-tier">{TIER_LABEL[s.tier]}</span><span>{s.title}</span></li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </Band>

      <Band id="nets" surface="forest" space="md" label="take-your-learning-into-the-nets">
        <div className="pl-split pl-split-flip">
          <div className="pl-split-body">
            <Header eyebrow={C.nets.eyebrow} title={C.nets.title} id="take-your-learning-into-the-nets" intro={C.nets.intro} />
            {stance && (
              <div className="pl-drill" data-a-o="">
                <p className="pl-drill-label">Try it: {stance.title}</p>
                <p>{stance.tryIt}</p>
              </div>
            )}
          </div>
          <div className="pl-split-media"><Figure src={C.nets.photo} alt={C.nets.photoAlt} ratio="4 / 5" position="40% 60%" /></div>
        </div>
      </Band>

      <Band id="feedback" surface="ivory" space="lg" label="turn-technical-feedback-into-practice">
        <Header eyebrow={C.feedback.eyebrow} title={C.feedback.title} id="turn-technical-feedback-into-practice" intro={C.feedback.intro} />
        <ul className="pl-links" data-a-o="">
          {C.feedback.links.map((l) => {
            const target = getLesson(l.lessonId);
            return (
              <li key={l.point}>
                <span className="pl-link-from"><Icon name="review" size={20} />{l.point}</span>
                <Icon name="arrow" size={20} />
                <span className="pl-link-to"><Icon name="book" size={20} />{target?.title}</span>
              </li>
            );
          })}
        </ul>
        <p className="pl-note pl-note-light">{C.feedback.note}</p>
      </Band>

      <Band id="habits" surface="navy" space="md" label="build-consistent-training-habits">
        <Header eyebrow={C.habits.eyebrow} title={C.habits.title} id="build-consistent-training-habits" />
        <ul className="pl-three" data-a-o="">
          {C.habits.items.map((h) => (
            <li key={h.title}>
              <span className="pl-rail-icon"><Icon name={h.icon as IconName} size={24} /></span>
              <h3 className="pl-h3">{h.title}</h3>
              <p>{h.text}</p>
            </li>
          ))}
        </ul>
      </Band>

      <Band id="start" surface="navy" space="lg" label="start-your-next-training-programme">
        <div className="pl-cta-block">
          <H2 id="start-your-next-training-programme">{C.cta.title}</H2>
          <Lede max={52}>{C.cta.text}</Lede>
          <Cta href="/auth/sign-up">{C.cta.button}</Cta>
        </div>
      </Band>
    </>
  );
}
