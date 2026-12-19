import fs from 'fs';
import path from 'path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { STEPS_EVENT, parseStepsState, serialiseMessage, stepsCopy, type StepsState } from '@/lib/wellness/steps-bridge';
import { STEPS_EVENT as PHONE_EVENT, parsePageMessage, stepsPayload, stepsStateScript } from '../../expo/lib/stepsBridge';
import { StepsStrip } from '@/components/wellness/v1/StepsStrip';

const root = path.join(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

const base: StepsState = { type: 'steps:state', platform: 'ios', steps: 4200, source: 'apple_health', status: 'ready', syncing: false, scoresToday: null, error: null };

describe('steps bridge messages', () => {
  it('the phone and the page use the same event name', () => {
    expect(PHONE_EVENT).toBe(STEPS_EVENT);
  });

  it('what the phone sends is what the page reads', () => {
    const payload = stepsPayload({ platform: 'ios', steps: 4200, source: 'apple_health', status: 'ready', syncing: true, result: { totalScoresToday: 4 }, error: null });
    const script = stepsStateScript(payload);
    expect(script).toContain('window.__shiftupSteps');
    expect(script).toContain(`'${STEPS_EVENT}'`);
    const json = script.slice(script.indexOf('var s=') + 6, script.indexOf(';window.__shiftupSteps'));
    expect(parseStepsState(JSON.parse(json))).toEqual({ ...base, syncing: true, scoresToday: 4 });
  });

  it('keeps a script tag in an error message from breaking out of the injected script', () => {
    const script = stepsStateScript(stepsPayload({ platform: 'ios', steps: 0, status: 'ready', syncing: false, error: '</script><b>' }));
    expect(script).not.toContain('</script>');
  });

  it('rejects anything that is not a steps state, and cleans odd values', () => {
    expect(parseStepsState(null)).toBeNull();
    expect(parseStepsState({ type: 'other' })).toBeNull();
    expect(parseStepsState({ type: 'steps:state', status: 'nonsense' })).toBeNull();
    expect(parseStepsState({ type: 'steps:state', status: 'ready', steps: -5, source: 'mystery', platform: 'tv' })).toMatchObject({ steps: 0, source: null, platform: 'web' });
  });

  it('the page asks for state and sync with messages the phone understands', () => {
    expect(parsePageMessage(serialiseMessage({ type: 'steps:ready' }))).toBe('steps:ready');
    expect(parsePageMessage(serialiseMessage({ type: 'steps:sync' }))).toBe('steps:sync');
    expect(parsePageMessage('{"type":"scroll","y":3}')).toBeNull();
    expect(parsePageMessage('nope')).toBeNull();
  });
});

describe('steps copy', () => {
  it('counts down to the bonus, then says it was earned', () => {
    expect(stepsCopy(base).hint).toContain('5,800 more for your 10,000-step bonus');
    expect(stepsCopy({ ...base, steps: 10500 }).hint).toBe('10,000 reached: bonus Scores earned');
    expect(stepsCopy({ ...base, steps: 5000 }).progress).toBe(0.5);
    expect(stepsCopy({ ...base, steps: 20000 }).progress).toBe(1);
  });

  it('names the source and the Scores earned today', () => {
    expect(stepsCopy(base).sourceNote).toContain('Apple Health');
    expect(stepsCopy({ ...base, platform: 'android', source: 'health_connect' }).sourceNote).toContain('Health Connect');
    expect(stepsCopy({ ...base, source: 'pedometer' }).sourceNote).toContain('this iPhone only');
    expect(stepsCopy({ ...base, scoresToday: 6 }).earned).toBe('+6 Scores earned today');
    expect(stepsCopy(base).earned).toBeNull();
  });

  it('gives the right guidance when steps are unavailable or not allowed', () => {
    expect(stepsCopy({ ...base, status: 'unavailable' })).toMatchObject({ showCount: false, showSync: false });
    expect(stepsCopy({ ...base, status: 'unavailable', platform: 'android' }).guidance).toContain('Health Connect from Google Play');
    expect(stepsCopy({ ...base, status: 'denied' }).guidance).toContain('Health or Motion access');
    expect(stepsCopy({ ...base, status: 'denied', platform: 'android' }).guidance).toContain('read Steps in Health Connect');
    expect(stepsCopy({ ...base, status: 'denied' }).showSync).toBe(true);
    expect(stepsCopy({ ...base, steps: 0 }).zeroHelp).toContain('Health app');
    expect(stepsCopy({ ...base, steps: 0, platform: 'android' }).zeroHelp).toBeNull();
  });
});

describe('the strip in the page', () => {
  it('renders nothing outside the phone app', () => {
    expect(renderToStaticMarkup(createElement(StepsStrip))).toBe('');
  });

  it('is the first card on Wellness Overview, above the check-in, and the old overlay is gone', () => {
    const page = read('src/app/(dashboard)/wellness/page.tsx');
    expect(page.indexOf('<StepsStrip')).toBeGreaterThan(0);
    expect(page.indexOf('<StepsStrip')).toBeLessThan(page.indexOf('<CheckIn'));
    expect(fs.existsSync(path.join(root, 'expo/lib/webInset.ts'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'expo/components/StepsCard.tsx'))).toBe(false);
    const hub = read('expo/components/HubScreen.tsx');
    expect(hub).not.toMatch(/Animated|translateY|position: 'absolute'/);
    expect(read('expo/app/web.tsx')).not.toMatch(/insetScript|onScrollY|topInset/);
  });

  it('syncs through the phone and leaves the sync code alone', () => {
    const strip = read('src/components/wellness/v1/StepsStrip.tsx');
    expect(strip).toContain("send({ type: 'steps:sync' })");
    expect(strip).toContain("send({ type: 'steps:ready' })");
    expect(strip).toContain('Sync now');
    const wellness = read('expo/app/(tabs)/wellness/index.tsx');
    expect(wellness).toContain('useSteps()');
    expect(wellness).toContain('onSync: refresh');
    expect(read('expo/app/web.tsx')).toContain("steps.onSync()");
  });
});
