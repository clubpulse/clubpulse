// The phone's side of the steps strip inside the Wellness Overview page. Keep in step with src/lib/wellness/steps-bridge.ts.
// Free of React Native imports so it can be tested on its own.

export const STEPS_EVENT = 'shiftup:steps';

export type StepsPayload = {
  type: 'steps:state';
  platform: string;
  steps: number;
  source: string | null;
  status: 'loading' | 'ready' | 'unavailable' | 'denied';
  syncing: boolean;
  scoresToday: number | null;
  error: string | null;
};

export function stepsPayload(input: {
  platform: string;
  steps: number;
  source?: string | null;
  status: StepsPayload['status'];
  syncing: boolean;
  result?: { totalScoresToday?: number } | null;
  error: string | null;
}): StepsPayload {
  return {
    type: 'steps:state',
    platform: input.platform,
    steps: input.steps,
    source: input.source ?? null,
    status: input.status,
    syncing: input.syncing,
    scoresToday: input.result?.totalScoresToday ?? null,
    error: input.error,
  };
}

/** Script that hands the state to the page and tells it to redraw. JSON is valid JavaScript, so it is inserted as it is. */
export function stepsStateScript(payload: StepsPayload): string {
  const json = JSON.stringify(payload).replace(/</g, '\\u003c');
  return `(function(){try{var s=${json};window.__shiftupSteps=s;window.dispatchEvent(new CustomEvent('${STEPS_EVENT}',{detail:s}));}catch(e){}})();true;`;
}

export type PageMessage = 'steps:ready' | 'steps:sync';

/** What a message from the page asks for, or null for anything else. */
export function parsePageMessage(data: string): PageMessage | null {
  try {
    const m = JSON.parse(data) as { type?: unknown };
    return m?.type === 'steps:ready' || m?.type === 'steps:sync' ? m.type : null;
  } catch {
    return null;
  }
}

/** What a screen needs to run the steps strip: the state to show, and what to do when the page asks for a sync. */
export type StepsBridge = { state: StepsPayload; onSync: () => void };
