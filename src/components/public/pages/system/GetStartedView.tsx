import Link from 'next/link';
import { Band, Wrap, Display, Eyebrow, Btn } from '../..';
import './system.css';

export function GetStartedView() {
  return (
    <>
      <Band tone="carbon" pad="s">
        <Wrap>
          <Eyebrow>Get started</Eyebrow>
          <Display as="h1" size="l">How would you like to start?</Display>
          <p className="pub-lede" style={{ marginTop: 20 }}>Clubs and players start in different places. Pick yours.</p>
        </Wrap>
      </Band>
      <div className="pg-doors">
        <Band tone="forest" pad="none" className="pg-door-band" as="div">
          <Link href="/contact" className="pg-door">
            <p className="pub-eyebrow" style={{ margin: 0 }}>For clubs</p>
            <h2>Register your club</h2>
            <p>Tell us about your club and we will set up the club dashboard with you: the noticeboard, your Scores rules and the four pillars for your players.</p>
            <span className="pub-btn" data-variant="secondary" style={{ pointerEvents: 'none' }}>Tell us about your club</span>
          </Link>
        </Band>
        <Band tone="lime" pad="none" className="pg-door-band" as="div">
          <Link href="/auth/sign-up" className="pg-door">
            <p className="pub-eyebrow" style={{ margin: 0 }}>For players</p>
            <h2>Join as a player</h2>
            <p>Start on Free (£0), whether or not your club is on SHIFTUP yet. Analysis, community, wellness and the academy, with Pro, Elite and Legend when you want more.</p>
            <span className="pub-btn" style={{ pointerEvents: 'none' }}>Create your account</span>
          </Link>
        </Band>
      </div>
      <Band tone="ivory" pad="s">
        <Wrap><p className="pub-prose" style={{ fontSize: 18 }}>Already have an account? <Link href="/auth/sign-in" className="pub-link" style={{ fontWeight: 700 }}>Sign in</Link></p></Wrap>
      </Band>
    </>
  );
}
