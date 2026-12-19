// Wellness: the same tabbed hub as the website (Overview, Mental Skills, My Routine, Recovery and workload, Fitness,
// Support). Today's steps come from Apple Health or Health Connect, which only the phone can read, so a compact native
// strip sits at the top of the Overview page, scrolls away with it, and syncs them. Every other page is the website's own.
import { StyleSheet, View } from 'react-native';
import { HubScreen } from '../../../components/HubScreen';
import { StepsCard } from '../../../components/StepsCard';
import { useSteps } from '../../../hooks/useSteps';

export default function WellnessHub() {
  const steps = useSteps();
  return (
    <HubScreen
      tab="wellness"
      header={(segment) => segment === 'overview' ? (
        <View style={styles.strip}>
          <StepsCard steps={steps.steps} source={steps.source} status={steps.status} syncing={steps.syncing} result={steps.result} error={steps.error} onSync={steps.refresh} />
        </View>
      ) : null}
    />
  );
}

// The web page below sits 32 pt in from each edge (the app shell's 16 pt plus the Wellness frame's 16 pt), so the strip matches it.
const styles = StyleSheet.create({ strip: { paddingHorizontal: 32, paddingBottom: 8 } });
