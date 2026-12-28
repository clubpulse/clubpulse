import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { StateNotice } from '../components/StateNotice';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { api, ApiError } from '../lib/api';
import type { Academy } from '../lib/academy';
import { colors, fonts, radius, spacing } from '../constants/theme';

export default function ProgressScreen() {
  const router = useRouter();
  const [data, setData] = useState<Academy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try { setData(await api<Academy>('/api/academy')); setError(null); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not load progress.'); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        {!data && !error && <StateNotice kind="loading" title="Loading your progress" />}
        {error && <Text style={{ color: colors.danger }}>{error}</Text>}
        {data && (
          <>
            <View style={styles.card}>
              <Text style={fonts.title}>Lessons</Text>
              <Text style={fonts.small}>{data.level.title} · {data.level.passed} of {data.level.total}</Text>
              {data.tracks.map((t) => <Text key={t.key} style={[fonts.regular, { marginTop: 8 }]}>{t.title} · {t.done}/{t.total}</Text>)}
            </View>
            <View style={styles.card}>
              <Text style={fonts.title}>Technique</Text>
              {data.fix ? <Text style={fonts.regular}>Lowest mark: {data.fix.label} ({data.fix.score})</Text> : <Text style={fonts.small}>Film a clip in Analyse and your lowest mark will show here.</Text>}
              {data.trend && <Text style={[fonts.small, { marginTop: 8 }]}>{data.trend}</Text>}
              {data.feedback?.[0] && <Text style={[fonts.regular, { marginTop: 8 }]}>Coach note. {data.feedback[0].note} Focus: {data.feedback[0].focus}</Text>}
            </View>
            <View style={styles.card}>
              <Text style={fonts.title}>This week</Text>
              <Text style={fonts.regular}>{data.plan ? data.plan.focus : 'No plan yet.'}</Text>
              <Pressable onPress={() => router.push('/academy-plan')}><Text style={styles.link}>{data.plan ? 'Open the plan' : 'Make a plan'}</Text></Pressable>
            </View>
            <View style={styles.card}>
              <Text style={fonts.title}>Skill pathways</Text>
              {(data.pathways ?? []).map((p) => (
                <Pressable key={p.key} onPress={() => router.push({ pathname: '/academy-pathway', params: { key: p.key } })}>
                  <Text style={[fonts.regular, { marginTop: 8 }]}>{p.title} · {p.secure ? 'Complete' : p.currentLabel}</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.card}>
              <Text style={fonts.title}>Certificates</Text>
              {data.tracks.filter((t) => t.total > 0 && t.done === t.total).map((t) => (
                <Pressable key={t.key} onPress={() => router.push({ pathname: '/academy-certificate', params: { track: t.key } })}>
                  <Text style={styles.link}>{t.title}</Text>
                </Pressable>
              ))}
              {(data.pathways ?? []).filter((p) => p.secure).map((p) => <Text key={p.key} style={styles.link}>{p.title} pathway</Text>)}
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
  card: { backgroundColor: colors.surface1, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.navyBorder, padding: spacing.lg },
  link: { color: colors.brandSky, fontWeight: '700', marginTop: 8 },
});
