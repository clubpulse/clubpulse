import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from './LogoLoader';
import { Card } from './Card';
import { api, ApiError } from '../lib/api';
import { colors, fonts, radius, spacing, tabularNums } from '../constants/theme';

import { Glyph } from './Glyph';
const SHIELD_COST = 20;

// streakDay comes from the last steps sync. The shield spends Scores to keep a streak alive on a
// day with no steps; the server decides whether it's allowed.
export function StreakCard({ streakDay, onUsed }: { streakDay: number; onUsed: () => void }) {
  const [loading, setLoading] = useState(false);

  async function useShield() {
    setLoading(true);
    try {
      await api('/api/steps/streak-shield', { method: 'POST' });
      Alert.alert('Streak protected', 'Your streak is safe for today.');
      onUsed();
    } catch (e) {
      Alert.alert('Streak shield', e instanceof ApiError ? e.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <View style={styles.row}>
        <Glyph e={streakDay > 0 ? 'fire' : 'sleeping-symbol'} size={32} />
        <View style={{ flex: 1 }}>
          <Text style={[fonts.title, tabularNums]}>{streakDay} day streak</Text>
          <Text style={fonts.small}>Hit your steps every day to keep it going</Text>
        </View>
      </View>
      <Pressable onPress={useShield} disabled={loading} accessibilityRole="button" style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}>
        {loading ? <ActivityIndicator color={colors.forest} /> : <Text style={styles.buttonText}>Use streak shield ({SHIELD_COST} Scores)</Text>}
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flame: { fontSize: 32 },
  button: {
    marginTop: spacing.lg, borderWidth: 1, borderColor: colors.navyBorder, borderRadius: radius.md,
    paddingVertical: spacing.md, alignItems: 'center', justifyContent: 'center', minHeight: 48,
  },
  buttonText: { color: colors.text, fontWeight: '600' },
});
