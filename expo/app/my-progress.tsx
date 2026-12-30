// My Progress: the player's own technique marks over time.
// Same summary as the website page /coaching-history (GET /api/analysis/my-progress).

import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StateNotice } from '../components/StateNotice';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import { Feather, Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius } from '../constants/theme';
import { downloadReport } from '../lib/reports';

type Session = { id: string; param: string; at: string; kind: 'ball' | 'pose'; headline: string; note: string | null; ballCount: number; avgMark: number | null };
type Report = { count: number; ballCount: number; poseCount: number; marks: number[]; speeds: number[]; markDelta: number | null; speedDelta: number | null; sessions: Session[] };

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// Latest 20 values as flex bars clipped inside the card, so bars never spill past its edge. The website draws the same chart.
function Series({ label, values, unit, color, delta }: { label: string; values: number[]; unit: string; color: string; delta: number | null }) {
  if (values.length < 2) return null;
  const latest = values[values.length - 1];
  const change = delta ?? latest - values[0];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const h = (v: number) => (hi === lo ? 18 : 8 + (28 * (v - lo)) / (hi - lo));
  const whole = unit === '/100';
  return (
    <GlowCard tint={color}>
      <Text style={fonts.small}>{label}</Text>
      <Text style={[fonts.title, { fontSize: 26, marginTop: 2, fontVariant: ['tabular-nums'] }]}>{whole ? String(Math.round(latest)) : latest.toFixed(1)} <Text style={fonts.small}>{unit}</Text></Text>
      <Text style={{ color: change >= 0 ? colors.success : colors.danger, fontWeight: '700', marginTop: 2, fontVariant: ['tabular-nums'] }}>{change >= 0 ? '+' : ''}{whole ? String(Math.round(change)) : change.toFixed(1)} since the first</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 36, marginTop: 10, overflow: 'hidden' }} accessibilityElementsHidden>
        {values.map((v, i) => <View key={i} style={{ flex: 1, minWidth: 0, height: h(v), borderRadius: 3, backgroundColor: i === values.length - 1 ? color : `${color}66` }} />)}
      </View>
      <Text style={[fonts.small, { marginTop: 8 }]}>Latest {values.length}, oldest to newest</Text>
    </GlowCard>
  );
}

export default function MyProgressScreen() {
  const router = useRouter();
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setReport(await api<Report>('/api/analysis/my-progress')); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load your sessions.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const intro = report && report.count > 0
    ? `${report.count} session${report.count === 1 ? '' : 's'} · ${report.poseCount + report.ballCount} ball${report.poseCount + report.ballCount === 1 ? '' : 's'}`
    : 'Your marks collect here after you film.';

  return (
    <Screen title="My Progress" intro={intro} onRefresh={load}>
      <Pressable onPress={() => { void downloadReport('/api/reports/progress', 'shiftup-progress.pdf').catch(() => null); }} accessibilityRole="button" accessibilityLabel="Download report" style={{ minHeight: 48, flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center', backgroundColor: '#C6FF1A', borderRadius: 6 }}>
        <Ionicons name="download-outline" size={18} color="#0A1024" />
        <Text style={{ color: '#0A1024', fontWeight: '800' }}>Download report</Text>
      </Pressable>
      {!report && !error && <StateNotice kind="loading" title="Loading your progress" />}
      {!!error && !report && <StateNotice kind="error" title="Progress could not be loaded" body={error} onRetry={load} />}
      {report?.count === 0 && (
        <GlowCard tint={colors.brandSky}>
          <Feather name="bar-chart-2" size={28} color={colors.forest} />
          <Text style={[fonts.title, { marginTop: 10 }]}>Nothing saved yet</Text>
          <Text style={[fonts.small, { marginTop: 4 }]}>Film a shot or a delivery. Each mark lands here, newest first.</Text>
          <Pressable onPress={() => router.push('/analyse')} accessibilityRole="button" accessibilityLabel="Analyse a clip" style={{ marginTop: 14, alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: radius.md, backgroundColor: colors.brandPrimary }}>
            <Text style={{ color: colors.ink, fontWeight: '700' }}>Analyse a clip</Text>
          </Pressable>
        </GlowCard>
      )}
      {report && report.count > 0 && (
        <>
          <Series label="Technique mark" values={report.marks} unit="/100" color={colors.success} delta={report.markDelta} />
          <Series label="Delivery speed" values={report.speeds} unit="km/h" color={colors.forest} delta={report.speedDelta} />
          <Text style={fonts.title}>Sessions</Text>
          {report.sessions.map((s) => (
            <Pressable key={s.param} onPress={() => router.push({ pathname: '/web', params: { path: `/sessions/${s.param}`, title: 'Session report' } } as never)}
              accessibilityRole="button" accessibilityLabel={`Open session from ${day(s.at)}, ${s.ballCount} ${s.ballCount === 1 ? 'ball' : 'balls'}`}
              style={{ minHeight: 44, gap: 4, paddingVertical: 8, borderTopWidth: 1, borderTopColor: 'rgba(16,18,17,0.12)' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Feather name={s.kind === 'ball' ? 'target' : 'activity'} size={18} color={s.kind === 'ball' ? colors.forest : colors.success} />
                <Text style={[fonts.regular, { fontWeight: '700' }]}>{day(s.at)}</Text>
                <View style={{ backgroundColor: '#C6FF1A', borderRadius: 4, paddingHorizontal: 10, paddingVertical: 2 }}>
                  <Text style={{ color: '#0A1024', fontWeight: '700', fontSize: 12 }}>{s.ballCount} {s.ballCount === 1 ? 'ball' : 'balls'}</Text>
                </View>
                <Text style={{ color: s.kind === 'ball' ? colors.forest : colors.success, fontWeight: '700' }}>{s.kind === 'ball' ? s.headline : s.avgMark !== null ? `${s.avgMark} avg` : s.headline}</Text>
              </View>
              {!!s.note && <Text style={[fonts.small, { color: colors.text, lineHeight: 20 }]}>{s.note}</Text>}
            </Pressable>
          ))}
        </>
      )}
    </Screen>
  );
}
