import { PublicShell, Band, Wrap, Display, Eyebrow, Lede, Btn, PitchPlan, Trajectory, Caption } from '@/components/public';
import '@/components/public/pages/system/system.css';

// Public landing for /analyse when signed out. The copy, including the standing note that Coach AI is not biomechanically
// validated, is the existing copy. The score ring is an example only and is labelled as one.
const FEATURES = ['Bowling & batting analysis', 'Works on any phone or laptop camera', '33-point body tracking', 'A score and tips on what to work on'];

export function AnalyseLanding() {
  return (
    <PublicShell>
      <Band tone="carbon" pad="l">
        <Wrap>
          <div className="pub-grid pub-align-center">
            <div className="pub-span-7">
              <Eyebrow>SHIFTUP Analyse</Eyebrow>
              <Display as="h1" size="l">Check your <em>technique on video</em></Display>
              <Lede style={{ marginTop: 24 }}>Film your bowling action or batting technique and see what to work on. The app tracks 33 points on your body and gives a score out of 100. Coach AI is still in development and has not been biomechanically validated.</Lede>
              <ul className="pg-ledger" style={{ marginTop: 40, maxWidth: 640 }}>
                {FEATURES.map((f) => (<li key={f} style={{ paddingBlock: 14 }}><p style={{ fontSize: 18 }}>{f}</p></li>))}
              </ul>
              <div className="pub-btn-row" style={{ marginTop: 36 }}>
                <Btn href="/auth/sign-up">Start on Free</Btn>
                <Btn href="/auth/sign-in?redirectTo=/analyse" variant="secondary" arrow={false}>Sign in</Btn>
              </div>
            </div>
            <div className="pub-span-4 pub-start-9">
              <PitchPlan title="Illustrative delivery path on a pitch plan" stroke="rgba(245,244,239,.6)" draw><Trajectory draw /></PitchPlan>
              <Caption>Illustrative diagram. Example only, not a measurement.</Caption>
            </div>
          </div>
        </Wrap>
      </Band>
    </PublicShell>
  );
}
