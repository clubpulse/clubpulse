// Development: where each technique mark is heading over the next 5 sessions.
// Same summary as the website (GET /api/analysis/development).

import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StateNotice } from '../components/StateNotice';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import { Glyph } from '../components/Glyph';
import { colors, display, fonts, spacing, tabularNums } from '../constants/theme';

type Word = 'Improving' | 'Steady' | 'Slipping';
type Metric = {
  id: string; group: 'bowling' | 'technique'; label: string; values: number[];
  current: number; projected: number; unit: string; fit: number; word: Word;
};
type Session = { id: string; at: string; kind: 'ball' | 'pose'; summary: string };
type Report = {
  sessionCount: number; ballGap: number; poseGap: number; ballCount: number; poseCount: number;
  ballNote: string | null; poseNote: string | null; metrics: Metric[]; timeline: Session[];
};

const TONE: Record<Word, string> = { Improving: colors.success, Steady: 'rgba(255,255,255,0.72)', Slipping: colors.danger };
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function Bars({ values, projected, color }: { values: number[]; projected: number; color: string }) {
  const all = [...values, projected];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const h = (v: number) => (hi === lo ? 18 : 8 + (28 * (v - lo)) / (hi - lo));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 36, marginTop: 10 }} accessibilityElementsHidden>
      {values.map((v, i) => <View key={i} style={{ width: 8, height: h(v), borderRadius: 2, backgroundColor: i === values.length - 1 ? color : `${color}66` }} />)}
      <View style={{ width: 8, height: h(projected), borderRadius: 2, borderWidth: 1.5, borderColor: color, borderStyle: 'dashed' }} />
    </View>
  );
}

export default function DevelopmentScreen() {
  const router = useRouter();
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setReport(await api<Report>('/api/analysis/development')); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load your sessions.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const film = () => router.push('/analyse');

  return (
    <Screen title="Development" intro="Where each mark is heading over your next 5 sessions." onRefresh={load}>
      {!report && !error && <StateNotice kind="loading" title="Loading your development" />}
      {!!error && <StateNotice kind="error" title="Your development did not load" body={error} onRetry={load} />}
      {report?.sessionCount === 0 && (
        <GlowCard tint={colors.brandSky}>
          <Glyph e="chart-with-upwards-trend" size={28} />
          <Text style={[fonts.title, { marginTop: 10 }]}>No sessions yet</Text>
          <Text style={[fonts.small, { marginTop: 4 }]}>Analyse a shot or a delivery twice, and the trend shows up here.</Text>
          <Pressable onPress={film} accessibilityRole="button" accessibilityLabel="Start analysing" style={{ marginTop: 14, alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 8, backgroundColor: colors.brandPrimary }}>
            <Text style={{ color: colors.white, fontWeight: '700' }}>Start analysing</Text>
          </Pressable>
        </GlowCard>
      )}
      {report && report.sessionCount > 0 && (['bowling', 'technique'] as const).map((group) => {
        const list = report.metrics.filter((m) => m.group === group);
        const gap = group === 'bowling' ? report.ballGap : report.poseGap;
        const count = group === 'bowling' ? report.ballCount : report.poseCount;
        if (list.length === 0 && gap === 0) return null;
        const color = group === 'bowling' ? colors.brandSky : colors.success;
        const note = group === 'bowling' ? report.ballNote : report.poseNote;
        return (
          <View key={group} style={{ gap: spacing.sm }}>
            <Text style={[fonts.title, { marginTop: 4 }]}>{group === 'bowling' ? 'Bowling' : 'Technique'}</Text>
            {list.map((m, i) => {
              const delta = m.projected - m.current;
              return (
                <GlowCard key={m.id} index={i} tint={color}>
                  <Text style={fonts.small}>{m.label}</Text>
                  <Text style={[fonts.title, tabularNums, { fontFamily: display.heavy, fontSize: 30, marginTop: 2 }]}>{m.current.toFixed(1)}{m.unit}</Text>
                  <Text style={[tabularNums, { color: TONE[m.word], fontWeight: '700', marginTop: 2 }]}>{m.word} · {delta >= 0 ? '+' : ''}{delta.toFixed(1)}{m.unit} in 5</Text>
                  <Bars values={m.values} projected={m.projected} color={color} />
                  <Text style={[fonts.small, tabularNums, { marginTop: 8 }]}>{m.values.length} sessions · {m.fit}% fit · next {m.projected.toFixed(1)}{m.unit}</Text>
                </GlowCard>
              );
            })}
            {gap > 0 && count > 0 && (
              <Text style={fonts.small}>{gap} more {group === 'bowling' ? 'ball-track' : 'technique'} session{gap === 1 ? '' : 's'} and this trend unlocks.</Text>
            )}
            {!!note && (
              <GlowCard tint={color}>
                <Text style={[fonts.small, { color, fontWeight: '700' }]}>Latest note</Text>
                <Text style={[fonts.regular, { marginTop: 6, lineHeight: 21 }]}>{note}</Text>
              </GlowCard>
            )}
          </View>
        );
      })}
      {report && report.timeline.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={fonts.title}>Recent sessions</Text>
          {report.timeline.map((s) => (
            <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}>
              <Glyph e={s.kind === 'ball' ? 'direct-hit' : 'cricket-bat-and-ball'} size={18} />
              <Text style={[fonts.regular, { flex: 1 }]}>{s.kind === 'ball' ? 'Ball track' : 'Technique'}</Text>
              <Text style={[fonts.small, tabularNums]}>{day(s.at)}</Text>
              <Text style={[tabularNums, { color: s.kind === 'ball' ? colors.brandSky : colors.success, fontWeight: '700' }]}>{s.summary}</Text>
            </View>
          ))}
        </View>
      )}
      {report && report.sessionCount > 0 && (
        <Pressable onPress={() => router.push('/companion')} accessibilityRole="button" accessibilityLabel="Ask Coach AI" style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 8, backgroundColor: colors.brandPrimary }}>
          <Text style={{ color: colors.white, fontWeight: '700' }}>Ask Coach AI</Text>
        </Pressable>
      )}
    </Screen>
  );
}
