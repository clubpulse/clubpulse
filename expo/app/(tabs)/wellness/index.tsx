// Wellness: the same tabbed hub as the website (Overview, Mental Skills, My Routine, Recovery and workload, Fitness,
// Support). Today's steps come from Apple Health or Health Connect, which only the phone can read, so the phone
// reads and syncs them and hands them to the Overview page, which shows them as its first card (see lib/stepsBridge.ts).
// That keeps the card inside the page, so it scrolls with it. Every page is the website's own.
import { useMemo } from 'react';
import { Platform } from 'react-native';
import { HubScreen } from '../../../components/HubScreen';
import { useSteps } from '../../../hooks/useSteps';
import { stepsPayload } from '../../../lib/stepsBridge';

export default function WellnessHub() {
  const { steps, source, status, syncing, result, error, refresh } = useSteps();
  const state = useMemo(
    () => stepsPayload({ platform: Platform.OS, steps, source, status, syncing, result, error }),
    [steps, source, status, syncing, result, error],
  );
  const bridge = useMemo(() => ({ state, onSync: refresh }), [state, refresh]);
  return <HubScreen tab="wellness" steps={bridge} />;
}
