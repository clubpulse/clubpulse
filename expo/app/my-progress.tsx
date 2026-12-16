// My Progress: the player's own technique marks over time.
// Same summary as the website page /coaching-history (GET /api/analysis/my-progress).

import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import { Glyph } from '../components/Glyph';
import { colors, fonts, radius } from '../constants/theme';

type Session = { id: string; at: string; kind: 'ball' | 'pose'; headline: string; note: string | null };
type Report = { count: number; ballCount: number; poseCount: number; marks: number[]; speeds: number[]; sessions: Session[] };

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function Series({ label, values, unit, color }: { label: string; values: number[]; unit: string; color: string }) {
  if (values.length < 2) return null;
  const latest = values[values.length - 1];
  const delta = latest - values[0];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const h = (v: number) => (hi === lo ? 18 : 8 + (28 * (v - lo)) / (hi - lo));
  const shown = unit === '/100' ? String(Math.round(latest)) : latest.toFixed(1);
  const change = unit === '/100' ? String(Math.round(delta)) : delta.toFixed(1);
  return (
    <GlowCard tint={color}>
      <Text style={fonts.small}>{label}</Text>
      <Text style={[fonts.title, { fontSize: 26, marginTop: 2 }]}>{shown} <Text style={fonts.small}>{unit}</Text></Text>
      <Text style={{ color: delta >= 0 ? colors.success : colors.danger, fontWeight: '700', marginTop: 2 }}>{delta >= 0 ? '+' : ''}{change} since the first</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 36, marginTop: 10 }} accessibilityElementsHidden>
        {values.map((v, i) => <View key={i} style={{ width: 8, height: h(v), borderRadius: 3, backgroundColor: i === values.length - 1 ? color : `${color}66` }} />)}
      </View>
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
    ? `${report.count} session${report.count === 1 ? '' : 's'} · ${report.poseCount} technique · ${report.ballCount} ball track`
    : 'Your marks collect here after you film.';

  return (
    <Screen title="My Progress" intro={intro} onRefresh={load}>
      {!report && !error && <ActivityIndicator size="large" color={colors.gold} />}
      {!!error && <Text style={[fonts.small, { color: colors.danger }]}>{error}</Text>}
      {report?.count === 0 && (
        <GlowCard tint={colors.brandSky}>
          <Glyph e="bar-chart" size={28} />
          <Text style={[fonts.title, { marginTop: 10 }]}>Nothing saved yet</Text>
          <Text style={[fonts.small, { marginTop: 4 }]}>Film a shot or a delivery. Each mark lands here, newest first.</Text>
          <Pressable onPress={() => router.push('/analyse')} accessibilityRole="button" accessibilityLabel="Analyse a clip" style={{ marginTop: 14, alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: radius.md, backgroundColor: colors.brandPrimary }}>
            <Text style={{ color: colors.white, fontWeight: '700' }}>Analyse a clip</Text>
          </Pressable>
        </GlowCard>
      )}
      {report && report.count > 0 && (
        <>
          <Series label="Technique mark" values={report.marks} unit="/100" color={colors.success} />
          <Series label="Delivery speed" values={report.speeds} unit="km/h" color={colors.brandSky} />
          <Text style={fonts.title}>Sessions</Text>
          {report.sessions.map((s) => (
            <View key={s.id} style={{ gap: 4, paddingVertical: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Glyph e={s.kind === 'ball' ? 'direct-hit' : 'cricket-bat-and-ball'} size={18} />
                <Text style={[fonts.regular, { fontWeight: '700', flex: 1 }]}>{s.kind === 'ball' ? 'Ball track' : 'Technique'}</Text>
                <Text style={{ color: s.kind === 'ball' ? colors.brandSky : colors.success, fontWeight: '700' }}>{s.headline}</Text>
              </View>
              <Text style={fonts.small}>{day(s.at)}</Text>
              {!!s.note && <Text style={[fonts.small, { color: colors.text, lineHeight: 20 }]}>{s.note}</Text>}
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}
