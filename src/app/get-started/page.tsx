import type { Metadata } from 'next';
import Link from 'next/link';
import { ClosureShell } from '@/components/features/ClosureShell';

export const metadata: Metadata = {
  title: 'Get started',
  description: 'Register your club with SHIFTUP, or join as a player.',
};

export default function GetStartedPage() {
  return (
    <ClosureShell>
      <section className="fx-s fx-dark cl-top">
        <div className="cl-in">
          <p className="fx-eyebrow"><i />Get started</p>
          <h1 className="fx-h2">How would you like to start?</h1>
          <p className="fx-lede" style={{ marginTop: 20 }}>Clubs and players start in different places. Pick yours.</p>
          <div className="cl-pair">
            <Link href="/contact" className="cl-card">
              <span className="fx-note">For clubs</span>
              <strong className="fx-h3">Register your club</strong>
              <span className="fx-body">Tell us about your club and we will set up the club dashboard with you: the noticeboard, your Scores rules and the four pillars for your players.</span>
              <b>Tell us about your club <span aria-hidden="true">{'\u2192'}</span></b>
            </Link>
            <Link href="/auth/sign-up" className="cl-card">
              <span className="fx-note">For players</span>
              <strong className="fx-h3">Join as a player</strong>
              <span className="fx-body">Start on Free (£0), whether or not your club is on SHIFTUP yet. Analysis, community, wellness and the academy, with Pro, Elite and Legend when you want more.</span>
              <b>Create your account <span aria-hidden="true">{'\u2192'}</span></b>
            </Link>
          </div>
          <p className="fx-body" style={{ marginTop: 28 }}>Already have an account? <Link href="/auth/sign-in" className="fx-link">Sign in</Link></p>
        </div>
      </section>
    </ClosureShell>
  );
}
