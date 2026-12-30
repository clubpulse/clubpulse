import { Pressable, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Card } from './Card';
import { colors, fonts, radius, spacing } from '../constants/theme';

export function SportingSoulCard() {
  const router = useRouter();

  return (
    <Card style={styles.card}>
      <Text style={styles.label}>SPORTING SOUL</Text>
      <Text style={fonts.title}>Your season, in words</Text>
      <Text style={[fonts.small, { marginTop: spacing.xs }]}>
        An AI-written story of your season, built from your real stats.
      </Text>
      <Pressable onPress={() => router.push('/sporting-soul')} accessibilityRole="button" accessibilityLabel="Read my Sporting Soul story" style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}>
        <Text style={styles.buttonText}>Read my story</Text>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderColor: colors.gold },
  label: { ...fonts.small, letterSpacing: 1, color: colors.forest, marginBottom: spacing.sm },
  button: { marginTop: spacing.lg, backgroundColor: colors.gold, borderRadius: 8, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: colors.navy, fontWeight: '700' },
});
