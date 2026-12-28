import { Band, Cta, Eyebrow, H1, H2, Lede, Note, TextLink } from '@/components/pillars/primitives';
import { SCORES as C } from './copy';

export function ScoresPage() {
  return (
    <>
      <section id="top" data-hero="" className="pu-hero" aria-labelledby="scores-h1" style={{ background: 'linear-gradient(180deg,#0A1024,#10251E)' }}>
        <div className="pl-wrap pu-hero-solo">
          <Eyebrow>{C.hero.eyebrow}</Eyebrow>
          <H1 id="scores-h1">{C.hero.title}</H1>
          <Lede max={52}>{C.hero.lede}</Lede>
        </div>
      </section>
      <Band id="about" surface="ivory" space="lg" label="what-to-know">
        <H2 id="what-to-know">{C.about.title}</H2>
        <ul className="pu-statusrow" style={{ marginTop: 32, color: '#0A1024' }} data-a-o="">
          {C.about.cards.map((c) => (
            <li key={c.title} style={{ borderColor: 'rgba(10,16,36,.2)' }}><h3>{c.title}</h3><p>{c.text}</p></li>
          ))}
        </ul>
        <Note tone="light">{C.note}</Note>
      </Band>
      <Band id="next" surface="navy" space="md" label="explore-shiftup">
        <div className="pl-cta-block">
          <H2 id="explore-shiftup">{C.next.title}</H2>
          <Lede max={52}>{C.next.text}</Lede>
          <div className="pl-actions"><Cta href="/pricing">{C.next.primary}</Cta><TextLink href="/faq">{C.next.secondary}</TextLink></div>
        </div>
      </Band>
    </>
  );
}
