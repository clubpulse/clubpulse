import { PublicShell, Band, Wrap, Display, Eyebrow, Btn, TextLink, StumpsMark } from '../..';
import './system.css';

export function NotFoundView() {
  return (
    <PublicShell>
      <Band tone="carbon" pad="none" className="pg-nf">
        <Wrap>
          <Eyebrow>Error 404</Eyebrow>
          <p className="pg-nf-code" aria-hidden="true">404</p>
          <Display as="h1" size="l" style={{ marginTop: 12 }}>Page not found</Display>
          <p className="pub-lede" style={{ marginTop: 20, maxWidth: '30em' }}>That page does not exist, or it has moved. Head back to the home page and pick up from there.</p>
          <div className="pub-btn-row" style={{ marginTop: 32 }}>
            <Btn href="/">Back to home</Btn>
            <TextLink href="/support">Support and safeguarding</TextLink>
          </div>
        </Wrap>
        <StumpsMark className="pg-nf-art" stroke="rgba(245,244,239,.7)" />
      </Band>
    </PublicShell>
  );
}
