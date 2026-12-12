// Coming soon for Feed or Net Challenges while the network flag is off.
// Does not call the feed or challenges API.

import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlowCard } from './Magic';
import { MotionIcon } from './MotionIcon';
import { colors, display, spacing } from '../constants/theme';

const COPY = {
  feed: {
    icon: 'chatbubbles' as const,
    title: 'Feed',
    body: 'Before and after posts from training will show here. The network is not open yet, so there is nothing to read or post.',
  },
  challenges: {
    icon: 'flag' as const,
    title: 'Net Challenges',
    body: 'This week\'s net challenges, for people aged 18 and over, will show here. Nothing to enter until the network opens.',
  },
  coach: {
    icon: 'school' as const,
    title: 'Find a Coach',
    body: 'Coaches near you will show here once the network opens. Nothing to search until then.',
  },
};

export function CommunitySoon({ kind }: { kind: keyof typeof COPY }) {
  const copy = COPY[kind];
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.pad}>
        <GlowCard tint="#F8509A">
          <MotionIcon name={copy.icon} color="#F8509A" size={36} />
          <Text style={styles.eyebrow}>OPENS SOON</Text>
          <Text style={styles.title} accessibilityRole="header">{copy.title}</Text>
          <Text style={styles.body}>{copy.body}</Text>
        </GlowCard>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  pad: { padding: spacing.lg },
  eyebrow: { marginTop: 14, fontSize: 12, fontWeight: '700', letterSpacing: 1.4, color: colors.gold },
  title: { fontFamily: display.heavy, fontSize: 28, color: colors.white, letterSpacing: -0.4, marginTop: 6 },
  body: { marginTop: 8, fontSize: 15, lineHeight: 22, color: 'rgba(255,255,255,0.74)' },
});
