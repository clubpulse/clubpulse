import { Band, Cta, Eyebrow, Figure, H1, H2, Header, Lede, Note, SampleTag, TextLink } from '../primitives';
import { Icon, type IconName } from '../icons';
import { COMMUNITY as C } from './copy';

export function CommunityPage() {
  return (
    <>
      <section id="top" data-hero="" className="pl-hero pl-hero-community" aria-labelledby="community-h1">
        <div className="pl-wrap pl-hero-grid">
          <div className="pl-hero-copy">
            <Eyebrow>{C.hero.eyebrow}</Eyebrow>
            <H1 id="community-h1">{C.hero.title}</H1>
            <Lede>{C.hero.lede}</Lede>
            <div className="pl-actions"><Cta href="#who" anchor="who">{C.hero.primary}</Cta></div>
          </div>
          <div className="pl-hero-media"><Figure src={C.hero.photo} alt={C.hero.photoAlt} ratio="21 / 9" position="50% 60%" priority /></div>
        </div>
      </section>

      <Band id="shared" surface="forest" space="lg" label="a-shared-love-of-the-game">
        <div className="pl-quote">
          <Header eyebrow={C.shared.eyebrow} title={C.shared.title} id="a-shared-love-of-the-game" />
          <Lede max={52}>{C.shared.text}</Lede>
        </div>
      </Band>

      <Band id="conversations" surface="navy" space="lg" label="cricket-conversations-and-connections">
        <Header eyebrow={C.conversations.eyebrow} title={C.conversations.title} id="cricket-conversations-and-connections" intro={C.conversations.intro} />
        <div className="pl-browser" data-a-o="" role="group" aria-label="Sample Community feed on the web">
          <div className="pl-browser-bar" aria-hidden="true"><span /><span /><span /></div>
          <div className="pl-browser-body">
            <ul className="pl-chips" aria-label="Feed reach">{C.conversations.scopes.map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="pl-composer">{C.conversations.composer}</p>
            {C.conversations.posts.map((p, i) => (
              <article key={i} className="pl-post">
                <h3 className="pl-h4">{p.who}</h3>
                <p>{p.text}</p>
                <p className="pl-post-meta">{p.replies} replies</p>
              </article>
            ))}
          </div>
        </div>
        <SampleTag>{C.conversations.sample}</SampleTag>
        <Note>{C.conversations.safety}</Note>
      </Band>

      <Band id="place" surface="ivory" space="md" label="find-your-place-in-the-game">
        <Header eyebrow={C.place.eyebrow} title={C.place.title} id="find-your-place-in-the-game" />
        <ul className="pl-three" data-a-o="">
          {C.place.items.map((i) => (
            <li key={i.title}><span className="pl-rail-icon"><Icon name={i.icon as IconName} size={24} /></span><h3 className="pl-h3">{i.title}</h3><p>{i.text}</p></li>
          ))}
        </ul>
      </Band>

      <Band id="who" surface="forest" space="lg" label="who-can-use-community">
        <Header eyebrow={C.who.eyebrow} title={C.who.title} id="who-can-use-community" />
        <ul className="pl-checks" data-a-o="">{C.who.lines.map((l) => <li key={l}><Icon name="check" size={20} /><span>{l}</span></li>)}</ul>
        <Note>{C.who.note}</Note>
        <TextLink href="/safeguarding">{C.who.link}</TextLink>
      </Band>

      <Band id="start" surface="navy" space="lg" label="be-part-of-the-cricket-community">
        <div className="pl-cta-block">
          <H2 id="be-part-of-the-cricket-community">{C.cta.title}</H2>
          <Lede max={52}>{C.cta.text}</Lede>
          <Cta href="/auth/sign-up">{C.cta.button}</Cta>
        </div>
      </Band>
    </>
  );
}
