// The steps strip on the Wellness Overview page lives inside the website, but only the phone can read Apple Health or
// Health Connect. The phone and the page talk through the WebView:
//   phone -> page:  window event STEPS_EVENT with the steps state (also kept on window.__shiftupSteps for a late page)
//   page  -> phone: window.ReactNativeWebView.postMessage of { type: 'steps:ready' } or { type: 'steps:sync' }
// Keep in step with expo/lib/stepsBridge.ts. No browser or React Native imports here, so it is easy to test.

export const STEPS_EVENT = 'shiftup:steps';
export const STEPS_GOAL = 10000;

export type StepsPlatform = 'ios' | 'android' | 'web';
export type StepsStatus = 'loading' | 'ready' | 'unavailable' | 'denied';
export type StepsSourceName = 'apple_health' | 'health_connect' | 'pedometer';

export type StepsState = {
  type: 'steps:state';
  platform: StepsPlatform;
  steps: number;
  source: StepsSourceName | null;
  status: StepsStatus;
  syncing: boolean;
  /** Scores earned today, when the last sync said so */
  scoresToday: number | null;
  error: string | null;
};

export type PageMessage = { type: 'steps:ready' } | { type: 'steps:sync' };

const STATUSES: StepsStatus[] = ['loading', 'ready', 'unavailable', 'denied'];
const SOURCES: StepsSourceName[] = ['apple_health', 'health_connect', 'pedometer'];

/** A steps state from anything the phone sent, or null when it is not one. */
export function parseStepsState(value: unknown): StepsState | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (v.type !== 'steps:state') return null;
  if (!STATUSES.includes(v.status as StepsStatus)) return null;
  const steps = typeof v.steps === 'number' && Number.isFinite(v.steps) ? Math.max(0, Math.round(v.steps)) : 0;
  const source = SOURCES.includes(v.source as StepsSourceName) ? (v.source as StepsSourceName) : null;
  const platform: StepsPlatform = v.platform === 'ios' || v.platform === 'android' ? v.platform : 'web';
  const scores = typeof v.scoresToday === 'number' && Number.isFinite(v.scoresToday) ? v.scoresToday : null;
  return {
    type: 'steps:state',
    platform,
    steps,
    source,
    status: v.status as StepsStatus,
    syncing: v.syncing === true,
    scoresToday: scores,
    error: typeof v.error === 'string' && v.error ? v.error : null,
  };
}

export function serialiseMessage(message: PageMessage): string {
  return JSON.stringify(message);
}

/** What the strip says under the count, from the steps state. Plain words, no markup. */
export function stepsCopy(state: StepsState) {
  const left = Math.max(0, STEPS_GOAL - state.steps);
  const progress = Math.min(1, state.steps / STEPS_GOAL);
  const goal = STEPS_GOAL.toLocaleString('en-GB');
  const hint = state.steps >= STEPS_GOAL
    ? '10,000 reached: bonus Scores earned'
    : `${left.toLocaleString('en-GB')} more for your ${goal}-step bonus. You earn 1 Score per 1,000 steps.`;
  const sourceNote = state.source === 'apple_health'
    ? 'From Apple Health, including your watch and any apps that share steps with it.'
    : state.source === 'health_connect'
      ? 'From Health Connect, including your watch and any apps that share steps with it.'
      : state.source
        ? 'From this iPhone only. Allow Apple Health to count your watch or wearable too.'
        : null;
  const guidance = state.status === 'unavailable'
    ? state.platform === 'android'
      ? 'Install or update Health Connect from Google Play to earn Scores for your steps.'
      : 'Step tracking isn\u2019t available on this device.'
    : state.status === 'denied'
      ? state.platform === 'android'
        ? 'Allow SHIFTUP to read Steps in Health Connect to earn Scores for your steps.'
        : 'Allow Health or Motion access in Settings to earn Scores for your steps.'
      : null;
  const zeroHelp = state.platform === 'ios' && state.status === 'ready' && state.steps === 0 && !state.syncing
    ? 'Showing 0 after a walk? In the Health app go to your profile, then Apps, then SHIFTUP, and turn on Steps.'
    : null;
  const earned = state.scoresToday ? `+${state.scoresToday} Scores earned today` : null;
  return { progress, hint, sourceNote, guidance, zeroHelp, earned, showCount: state.status === 'ready' || state.status === 'loading', showSync: state.status !== 'unavailable' };
}
