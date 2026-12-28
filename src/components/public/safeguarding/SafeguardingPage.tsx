import Link from 'next/link';
import { Band, Eyebrow, H1, H2, Lede, Note } from '@/components/pillars/primitives';
import { Icon, type IconName } from '@/components/pillars/icons';
import { SAFEGUARDING as C } from './copy';

export function SafeguardingPage() {
  return (
    <>
      <section id="top" data-hero="" className="pu-hero pu-ivory-hero" aria-labelledby="safeguarding-h1">
        <div className="pl-wrap pu-hero-solo">
          <Eyebrow>{C.hero.eyebrow}</Eyebrow>
          <H1 id="safeguarding-h1">{C.hero.title}</H1>
          <Lede max={56}>{C.hero.lede}</Lede>
          <p className="pl-lead2"><strong>{C.hero.emergency}</strong></p>
          <nav aria-label="On this page"><ul className="pu-toc">{C.sections.map((s) => <li key={s.id}><a className="pl-textlink" href={`#${s.id}`} data-anchor={s.id}>{s.title}</a></li>)}<li><a className="pl-textlink" href="#policies" data-anchor="policies">{C.policies.title}</a></li></ul></nav>
        </div>
      </section>

      <Band id="controls" surface="ivory" space="lg" label="controls">
        <h2 className="pl-sr-only" id="controls">Account protections</h2>
        <div className="pu-trust" data-a-o="">
          {C.sections.map((s) => (
            <section key={s.id} id={s.id} className="pu-trust-item" aria-labelledby={`${s.id}-h`}>
              <span className="pl-rail-icon"><Icon name={s.icon as IconName} size={24} /></span>
              <h3 id={`${s.id}-h`}>{s.title}</h3>
              {s.lines.map((l) => <p key={l}>{l}</p>)}
            </section>
          ))}
        </div>
      </Band>

      <Band id="policies" surface="navy" space="md" label="policies-and-support">
        <H2 id="policies-and-support">{C.policies.title}</H2>
        <Lede max={52}>{C.policies.intro}</Lede>
        <ul className="pu-routes" style={{ marginTop: 32 }} data-a-o="">
          {C.policies.links.map((l) => <li key={l.href} className="pu-route"><h3><Link href={l.href} className="pl-textlink" style={{ fontFamily: 'inherit' }}>{l.label}</Link></h3><p>{l.text}</p></li>)}
        </ul>
        <Note>{C.policies.disclaimer}</Note>
      </Band>
    </>
  );
}
