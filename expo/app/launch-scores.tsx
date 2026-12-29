// The Scores screen: spendable wallet balance first, then this week, best week and season, then how to redeem.
// Figures come from the server; nothing is worked out here.

import { CLUB_ADMIN_NOTE } from '../lib/rewardsV1';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StateNotice } from '../components/StateNotice';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';
import { C } from '../components/v6/colors';
import { colors, display, fonts, spacing, v7 } from '../constants/theme';

type ScoresData = {
  weekly: number; best: number; season: number; isPersonalBest: boolean; weeklyMax: number; resets: string; balance: number;
  table: Array<{ key: string; label: string; points: number }>;
  earn: Array<{ key: string; label: string; points: number }>;
  canEarn: boolean;
};
const num = (n: number) => n.toLocaleString('en-GB');

export default function LaunchScoresScreen() {
  const router = useRouter();
  const [data, setData] = useState<ScoresData | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { setData(await api<ScoresData>('/api/home/scores')); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load your Scores.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openKit = () => router.push({ pathname: '/web', params: { path: '/kit-discounts', title: 'Kit Discounts' } } as never);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={C.lime} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>READY TO SPEND</Text>
          <View style={styles.big}>
            <Ionicons name="star-outline" size={26} color="#F5F4EF" accessible={false} />
            <Text style={styles.bigNum} accessibilityLabel={`${num(data?.balance ?? 0)} spendable Scores`}>{num(data?.balance ?? 0)}</Text>
          </View>
          <Text style={styles.gbp}>£{((data?.balance ?? 0) / 100).toFixed(2)} at the standard rate</Text>
          <Text style={styles.reset}>100 Scores = £1. One Score is 1p.</Text>
        </View>

        {!data && !error && <StateNotice kind="loading" title="Loading your Scores" />}
        {!!error && !data && <StateNotice kind="error" title="Scores could not be loaded" body={error} onRetry={load} />}

        {data && (
          <>
            <View style={styles.row}>
              <View style={[styles.card, styles.third]}>
                <Text style={styles.label}>This week</Text>
                <Text style={styles.value}>{num(data.weekly)}</Text>
                {data.isPersonalBest && <View style={styles.flag}><Text style={styles.flagText}>Personal best</Text></View>}
                <Text style={styles.hint}>Resets every {data.resets}</Text>
              </View>
              <View style={[styles.card, styles.third]}><Text style={styles.label}>Best week</Text><Text style={styles.value}>{num(data.best)}</Text></View>
              <View style={[styles.card, styles.third]}><Text style={styles.label}>Season</Text><Text style={styles.value}>{num(data.season)}</Text></View>
            </View>

            <View style={styles.card}>
              <Text style={styles.copy}>Swap Scores for rewards, gift cards, merch and kit discounts.</Text>
              <Pressable onPress={() => router.push('/marketplace' as never)} accessibilityRole="button" accessibilityLabel="Redeem Scores" style={styles.cta}>
                <Text style={styles.ctaText}>Redeem Scores</Text>
              </Pressable>
              <Pressable onPress={openKit} accessibilityRole="button" accessibilityLabel="Kit Discounts" style={styles.kit}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kitTitle}>Kit Discounts</Text>
                  <Text style={styles.hint}>Spend Scores on cricket kit deals</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#10251E" />
              </Pressable>
            </View>

            <View style={styles.card}>
              <Text style={fonts.title}>What earns Scores</Text>
              <Text style={[fonts.small, { marginTop: 4 }]}>{data.canEarn ? 'Each one counts once for each real event, and there is no weekly limit.' : CLUB_ADMIN_NOTE}</Text>
              <View style={{ marginTop: spacing.md, gap: 10 }}>
                {data.earn.map((r) => (
                  <View key={r.key} style={styles.line}>
                    <Text style={[fonts.regular, { flex: 1 }]}>{r.label}</Text>
                    <Text style={styles.pts}>+{r.points}</Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  hero: { backgroundColor: '#10251E', borderRadius: 0, padding: 20 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.4, color: 'rgba(245,244,239,0.78)' },
  big: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  bigNum: { fontFamily: display.heavy, fontSize: 44, color: '#F5F4EF', letterSpacing: -1, fontVariant: ['tabular-nums'] },
  reset: { fontSize: 13, color: 'rgba(245,244,239,0.78)', marginTop: 8 },
  gbp: { fontFamily: display.heavy, fontSize: 20, color: '#F5F4EF', marginTop: 6, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: spacing.md },
  third: { flex: 1, minWidth: 0 },
  card: { backgroundColor: C.card, borderRadius: 0, padding: 16, borderWidth: 1, borderColor: v7.rule },
  label: { fontSize: 13, fontWeight: '600', color: '#3d4440' },
  value: { fontFamily: display.heavy, fontSize: 26, color: colors.text, marginTop: 6, fontVariant: ['tabular-nums'] },
  weekLine: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  flag: { alignSelf: 'flex-start', marginTop: 6, borderColor: 'rgba(16,37,30,0.28)', borderWidth: 1, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  flagText: { fontSize: 11, fontWeight: '800', color: '#10251E' },
  hint: { fontSize: 12, color: '#3d4440', marginTop: 6 },
  copy: { fontSize: 14, lineHeight: 20, color: colors.text },
  cta: { marginTop: 14, minHeight: 48, borderRadius: 4, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  ctaText: { fontSize: 15, fontWeight: '800', color: C.ink },
  kit: { marginTop: 8, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 },
  kitTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pts: { fontFamily: display.heavy, fontSize: 16, color: '#10251E', fontVariant: ['tabular-nums'] },
});
