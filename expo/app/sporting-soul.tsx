import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Card } from '../components/Card';
import { api, ApiError, type SportingSoul } from '../lib/api';
import { colors, display, fonts, spacing } from '../constants/theme';

export default function SportingSoulScreen() {
  const router = useRouter();
  const [soul, setSoul] = useState<SportingSoul | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      setSoul(await api<SportingSoul>('/api/ai/sporting-soul', { method: 'POST' }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not write your story');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={fonts.heading} accessibilityRole="header">My Sporting Soul</Text>

        {!soul && (
          <Text style={fonts.small}>
            Your season, told as a story. It uses your real stats, so the more you log, the better it gets.
          </Text>
        )}

        {soul && (
          <>
            <Card style={{ borderColor: colors.gold }}>
              <Text style={styles.headline}>{soul.headline}</Text>
              <Text style={styles.achievement}>{soul.achievement}</Text>
            </Card>
            <Text style={styles.narrative}>{soul.narrative}</Text>
            <Card>
              <Text style={[fonts.small, { color: colors.forest, letterSpacing: 1 }]}>YOUR REWARD</Text>
              <Text style={[fonts.regular, { marginTop: spacing.xs }]}>{soul.rewardTrigger}</Text>
            </Card>
          </>
        )}

        {error && <Text style={{ color: colors.danger }} accessibilityLiveRegion="polite">{error}</Text>}

        <Pressable onPress={generate} disabled={loading} accessibilityRole="button" accessibilityState={{ disabled: loading, busy: loading }} style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}>
          {loading ? <ActivityIndicator color={colors.navy} /> : <Text style={styles.buttonText}>{soul ? 'Write it again' : 'Write my story'}</Text>}
        </Pressable>
        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  headline: { color: colors.forest, fontFamily: display.heavy, fontSize: 23 },
  achievement: { ...fonts.regular, marginTop: spacing.sm },
  narrative: { ...fonts.regular, lineHeight: 24 },
  button: { backgroundColor: colors.gold, borderRadius: 8, minHeight: 48, paddingVertical: spacing.md, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: colors.navy, fontWeight: '700', fontSize: 16 },
});
