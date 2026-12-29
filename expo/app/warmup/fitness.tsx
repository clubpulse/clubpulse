import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, ApiError } from '../../lib/api';
import { colors, fonts, radius, spacing } from '../../constants/theme';

type Band = { key: string; label: string; note: string; blocks: Array<{ key: string; title: string; steps: string[] }> };
type Payload = { review: boolean; suggested: string | null; bands: Band[] };

export default function FitnessScreen() {
  const [data, setData] = useState<Payload | null>(null);
  const [band, setBand] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Payload>('/api/wellness/fitness').then((d) => { setData(d); setBand(d.suggested); }).catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load fitness basics.'));
  }, []);

  const chosen = data?.bands.find((b) => b.key === band);
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={fonts.heading}>Fitness basics</Text>
        <Text style={fonts.small}>Strength, mobility and speed. One age group at a time.</Text>
        {data?.review && <Text style={styles.note}>A qualified coach reviews this before it is used with a group.</Text>}
        {error && <Text style={{ color: colors.danger }}>{error}</Text>}
        {!data && !error && <ActivityIndicator size="large" color={colors.forest} />}
        <View style={styles.row}>
          {data?.bands.map((b) => (
            <Pressable key={b.key} onPress={() => setBand(b.key)} style={[styles.chip, band === b.key && styles.chipOn]}>
              <Text style={[styles.chipText, band === b.key && { color: colors.background }]}>{b.label}</Text>
            </Pressable>
          ))}
        </View>
        {chosen && (
          <View>
            <Text style={[fonts.small, { marginBottom: spacing.sm }]}>{chosen.note}</Text>
            {chosen.blocks.map((block) => (
              <View key={block.key} style={styles.card}>
                <Text style={fonts.title}>{block.title}</Text>
                {block.steps.map((step) => <Text key={step} style={[fonts.regular, { marginTop: 8 }]}>{step}</Text>)}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  note: { color: colors.forest, lineHeight: 20 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: colors.navyBorder, borderRadius: radius.pill, paddingVertical: 8, paddingHorizontal: 12 },
  chipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { color: colors.text, fontWeight: '700' },
  card: { backgroundColor: colors.surface1, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.navyBorder, padding: spacing.lg, marginTop: spacing.sm },
});
