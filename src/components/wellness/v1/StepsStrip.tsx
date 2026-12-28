'use client';
// Today's steps, as the first card of the Wellness Overview page, but only inside the phone app. The count comes from
// Apple Health or Health Connect, which only the phone can read, so the phone sends it in (see lib/wellness/steps-bridge.ts)
// and "Sync now" asks the phone to sync. It is ordinary page content, so it scrolls with the page at full speed.
import { useEffect, useSyncExternalStore } from 'react';
import { STEPS_EVENT, parseStepsState, serialiseMessage, stepsCopy, type PageMessage, type StepsState } from '@/lib/wellness/steps-bridge';
import { card, eyebrow } from './WellnessFrame';

type Bridge = { ReactNativeWebView?: { postMessage: (data: string) => void }; __shiftupSteps?: unknown };
const w = () => window as unknown as Bridge;

function send(message: PageMessage) {
  try { w().ReactNativeWebView?.postMessage(serialiseMessage(message)); } catch { /* not in the app */ }
}

function subscribe(onChange: () => void) {
  window.addEventListener(STEPS_EVENT, onChange);
  return () => window.removeEventListener(STEPS_EVENT, onChange);
}

// The snapshot is the object the phone last sent, so it only changes when the phone sends something new
let lastRaw: unknown;
let lastParsed: StepsState | null = null;
function snapshot(): StepsState | null {
  const raw = w().__shiftupSteps;
  if (raw !== lastRaw) { lastRaw = raw; lastParsed = parseStepsState(raw); }
  return lastParsed;
}
const inAppSnapshot = () => typeof w().ReactNativeWebView !== 'undefined';
const noop = () => () => {};

export function StepsStrip() {
  const inApp = useSyncExternalStore(noop, inAppSnapshot, () => false);
  const state = useSyncExternalStore(subscribe, snapshot, () => null);
  useEffect(() => { if (inApp) send({ type: 'steps:ready' }); }, [inApp]);
  if (!inApp) return null;

  const copy = state ? stepsCopy(state) : null;
  return (
    <section aria-label="Today's steps" className="app-card" data-steps-strip style={{ ...card, display: 'grid', gap: 10 }}>
      <h2 style={eyebrow}>Today&apos;s steps</h2>
      {!state && <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.72)' }}>Reading your steps</p>}
      {state && copy && (
        <>
          {copy.guidance && <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: 'rgba(255,255,255,0.8)' }}>{copy.guidance}</p>}
          {copy.showCount && (
            <>
              <p className="stat-num" style={{ margin: 0, fontSize: 64, lineHeight: 1, display: 'flex', alignItems: 'baseline', gap: 8 }} data-steps-count>{state.steps.toLocaleString('en-GB')}<span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' }}>of 10,000</span></p>
              <div role="progressbar" aria-valuemin={0} aria-valuemax={10000} aria-valuenow={Math.min(state.steps, 10000)} aria-label="Progress to 10,000 steps"
                style={{ height: 8, borderRadius: 2, background: '#252925', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${copy.progress * 100}%`, background: '#F472B6', transition: 'width 400ms ease-out' }} />
              </div>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: 'rgba(255,255,255,0.8)' }}>{copy.hint}</p>
              {copy.sourceNote && <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'rgba(255,255,255,0.72)' }}>{copy.sourceNote}</p>}
              {copy.zeroHelp && <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'rgba(255,255,255,0.72)' }}>{copy.zeroHelp}</p>}
              {copy.earned && <p style={{ margin: 0, fontWeight: 700, color: '#C6FF1A' }}>{copy.earned}</p>}
            </>
          )}
          {state.error && <p role="alert" style={{ margin: 0, color: '#F8509A' }}>{state.error}</p>}
          {copy.showSync && (
            <button type="button" disabled={state.syncing} aria-busy={state.syncing} onClick={() => send({ type: 'steps:sync' })}
              style={{ minHeight: 48, borderRadius: 12, border: 0, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, fontSize: 16, opacity: state.syncing ? 0.7 : 1 }}>
              {state.syncing ? 'Syncing' : 'Sync now'}
            </button>
          )}
        </>
      )}
    </section>
  );
}
