import Link from 'next/link';
import { Band, Wrap, Display, Eyebrow, Lede } from '../..';
import { SupportSignposts } from '@/components/support/SupportSignposts';
import './system.css';

// Public. No sign-in, no consent and no personal data: this page must work for a visitor who is signed out, a junior whose
// account is waiting for a parent, and a locked account. Signposts come from src/lib/support/signposts.ts, unchanged.
export function SupportView() {
  return (
    <>
      <Band tone="forest" pad="none" className="pg-hero">
        <Wrap>
          <Eyebrow>Support and safeguarding</Eyebrow>
          <div className="pg-head">
            <Display as="h1" size="l">Who to contact if you are worried.</Display>
            <Lede>You do not need to be in a crisis to talk to someone. You do not need a SHIFTUP account, and nobody at SHIFTUP sees who opens this page. These services are free to contact.</Lede>
          </div>
        </Wrap>
      </Band>
      <Band tone="carbon" pad="m">
        <Wrap>
          <div className="pg-support">
            <div>
              <Display size="h3">For yourself or for a child.</Display>
              <p className="pub-caption" style={{ fontSize: 16 }}>This is information, not medical advice.</p>
              <p style={{ marginTop: 20 }}><Link href="/safeguarding" className="pub-link">How SHIFTUP approaches safeguarding</Link></p>
            </div>
            <SupportSignposts />
          </div>
        </Wrap>
      </Band>
    </>
  );
}
