// The Scores screen from the launch designs: This week, Best, Season, what each action is worth, and a gold flag when
// this week is a personal best. Figures come from the server; nothing is worked out here.

import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../lib/api';
import { GlowCard, Hero } from '../components/Magic';
import { colors, display, fonts, spacing } from '../constants/theme';

type ScoresData = {
  weekly: number; best: number; season: number; isPersonalBest: boolean; weeklyMax: number; resets: string;
  table: Array<{ key: string; label: string; points: number }>;
};
const num = (n: number) => n.toLocaleString('en-GB');

export default function LaunchScoresScreen() {
  const [data, setData] = useState<ScoresData | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { setData(await api<ScoresData>('/api/home/scores')); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load your Scores.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.gold} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
        <Hero from={colors.gold} to="#F59E0B">
          <Text style={styles.eyebrow}>THIS WEEK</Text>
          <View style={styles.big}>
            <Text style={styles.bigNum} accessibilityLabel={`${data?.weekly ?? 0} Scores this week`}>★ {num(data?.weekly ?? 0)}</Text>
            {data?.isPersonalBest && <View style={styles.flag}><Text style={styles.flagText}>🏅 Personal best</Text></View>}
          </View>
          {!!data && <Text style={styles.reset}>Resets every {data.resets}</Text>}
        </Hero>

        {!data && !error && <ActivityIndicator size="large" color={colors.gold} style={{ marginTop: spacing.lg }} />}
        {!!error && !data && <Text style={fonts.small}>{error}</Text>}

        {data && (
          <>
            <View style={styles.row}>
              <GlowCard tint={colors.gold} slot={styles.half}><Text style={styles.label}>Best week</Text><Text style={styles.value}>{num(data.best)}</Text></GlowCard>
              <GlowCard tint={colors.gold} slot={styles.half}><Text style={styles.label}>Season</Text><Text style={styles.value}>{num(data.season)}</Text></GlowCard>
            </View>

            <GlowCard tint={colors.gold}>
              <Text style={fonts.title}>What earns Scores</Text>
              <Text style={[fonts.small, { marginTop: 4 }]}>Each one counts once a day. The most you can earn in a week is about {num(data.weeklyMax)}.</Text>
              <View style={{ marginTop: spacing.md, gap: 10 }}>
                {data.table.map((r) => (
                  <View key={r.key} style={styles.line}>
                    <Text style={[fonts.regular, { flex: 1 }]}>{r.label}</Text>
                    <Text style={styles.pts}>+{r.points}</Text>
                  </View>
                ))}
              </View>
            </GlowCard>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.4, color: 'rgba(255,255,255,0.72)' },
  big: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.md, marginTop: 6 },
  bigNum: { fontFamily: display.heavy, fontSize: 44, color: colors.white, letterSpacing: -1 },
  flag: { backgroundColor: 'rgba(250,204,21,0.22)', borderColor: 'rgba(250,204,21,0.7)', borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  flagText: { fontSize: 13, fontWeight: '800', color: '#FACC15' },
  reset: { fontSize: 13, color: 'rgba(255,255,255,0.65)', marginTop: 6 },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  label: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.6)' },
  value: { fontFamily: display.heavy, fontSize: 26, color: colors.white, marginTop: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pts: { fontFamily: display.heavy, fontSize: 16, color: colors.gold },
});
