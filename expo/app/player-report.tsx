// Player Report: a coaching note from the last 10 matches.
// Same route as the website (POST /api/analysis/player-report). The model stays on the server.

import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import { Glyph } from '../components/Glyph';
import { colors, fonts, radius, spacing } from '../constants/theme';

type Rating = 'excellent' | 'good' | 'average' | 'poor';
type Trend = 'rising' | 'steady' | 'falling';
type Report = {
  summary: string;
  battingAnalysis?: string;
  bowlingAnalysis?: string;
  keyStrengths: string[];
  focusAreas: string[];
  nextMatchTarget: string;
  formRating: Rating;
  trend: Trend;
};

const RATING: Record<Rating, { label: string; color: string }> = {
  excellent: { label: 'Excellent form', color: colors.success },
  good: { label: 'Good form', color: colors.brandSky },
  average: { label: 'Average form', color: colors.gold },
  poor: { label: 'Needs work', color: colors.orange },
};
const TREND: Record<Trend, { label: string; color: string }> = {
  rising: { label: 'Rising', color: colors.success },
  steady: { label: 'Steady', color: 'rgba(255,255,255,0.72)' },
  falling: { label: 'Falling', color: colors.orange },
};

export default function PlayerReportScreen() {
  const router = useRouter();
  const [report, setReport] = useState<Report | null>(null);
  const [matches, setMatches] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function generate() {
    setLoading(true);
    setError('');
    try {
      const data = await api<{ report: Report; matchesAnalysed: number }>('/api/analysis/player-report', { method: 'POST', body: {} });
      setReport(data.report);
      setMatches(data.matchesAnalysed ?? 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not generate a report.');
    } finally {
      setLoading(false);
    }
  }

  const rating = report ? RATING[report.formRating] ?? RATING.average : null;
  const trend = report ? TREND[report.trend] ?? TREND.steady : null;
  const noMatches = /no match data/i.test(error);

  return (
    <Screen title="Player Report" intro={`A coaching note from your last ${matches || 10} matches.`}>
      {!report && (
        <GlowCard tint={colors.brandSky}>
          <Glyph e="bar-chart" size={28} />
          <Text style={[fonts.title, { marginTop: 10 }]}>Get your performance breakdown</Text>
          <Text style={[fonts.small, { marginTop: 4, lineHeight: 20 }]}>Strengths, what to work on, and one target for next time. Generated when you ask, from matches you have logged.</Text>
          <Pressable onPress={generate} disabled={loading} accessibilityRole="button" accessibilityLabel="Generate my report" style={{ marginTop: 14, alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center', paddingHorizontal: 18, borderRadius: radius.md, backgroundColor: loading ? 'rgba(198,255,26,0.45)' : colors.brandPrimary }}>
            {loading ? <ActivityIndicator color={colors.white} /> : <Text style={{ color: colors.white, fontWeight: '700' }}>Generate my report</Text>}
          </Pressable>
        </GlowCard>
      )}

      {!!error && (
        <View style={{ gap: 8 }}>
          <Text style={[fonts.small, { color: colors.danger, lineHeight: 20 }]}>{error}</Text>
          {noMatches && (
            <Pressable onPress={() => router.push({ pathname: '/web', params: { path: '/log-performance', title: 'Log Game' } })} accessibilityRole="button" accessibilityLabel="Log a game" style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ color: colors.brandSky, fontWeight: '700' }}>Log a game</Text>
            </Pressable>
          )}
        </View>
      )}

      {report && rating && trend && (
        <View style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <View style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.md, backgroundColor: `${rating.color}22` }}>
              <Text style={{ color: rating.color, fontWeight: '800' }}>{rating.label}</Text>
            </View>
            <View style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)' }}>
              <Text style={{ color: trend.color, fontWeight: '700' }}>{trend.label}</Text>
            </View>
            <View style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)' }}>
              <Text style={fonts.small}>{matches} matches</Text>
            </View>
          </View>

          <GlowCard tint={colors.brandSky}>
            <Text style={fonts.small}>Overall</Text>
            <Text style={[fonts.regular, { marginTop: 6, lineHeight: 22 }]}>{report.summary}</Text>
          </GlowCard>

          {!!report.battingAnalysis && (
            <GlowCard tint={colors.brandSky}>
              <Text style={[fonts.small, { color: colors.brandSky, fontWeight: '700' }]}>Batting</Text>
              <Text style={[fonts.regular, { marginTop: 6, lineHeight: 22 }]}>{report.battingAnalysis}</Text>
            </GlowCard>
          )}
          {!!report.bowlingAnalysis && (
            <GlowCard tint={colors.gold}>
              <Text style={[fonts.small, { color: colors.gold, fontWeight: '700' }]}>Bowling</Text>
              <Text style={[fonts.regular, { marginTop: 6, lineHeight: 22 }]}>{report.bowlingAnalysis}</Text>
            </GlowCard>
          )}

          <GlowCard tint={colors.success}>
            <Text style={[fonts.small, { color: colors.success, fontWeight: '700' }]}>Strengths</Text>
            {report.keyStrengths.map((s) => <Text key={s} style={[fonts.regular, { marginTop: 8, lineHeight: 21 }]}>{s}</Text>)}
          </GlowCard>
          <GlowCard tint={colors.orange}>
            <Text style={[fonts.small, { color: colors.orange, fontWeight: '700' }]}>Focus</Text>
            {report.focusAreas.map((s) => <Text key={s} style={[fonts.regular, { marginTop: 8, lineHeight: 21 }]}>{s}</Text>)}
          </GlowCard>

          <GlowCard tint={colors.brandSky}>
            <Glyph e="direct-hit" size={22} />
            <Text style={[fonts.small, { color: colors.brandSky, fontWeight: '700', marginTop: 8 }]}>Next target</Text>
            <Text style={[fonts.regular, { marginTop: 6, lineHeight: 22, fontWeight: '600' }]}>{report.nextMatchTarget}</Text>
          </GlowCard>

          <Pressable onPress={generate} disabled={loading} accessibilityRole="button" accessibilityLabel="Refresh report" style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}>
            <Text style={{ color: 'rgba(255,255,255,0.6)', fontWeight: '700' }}>{loading ? 'Refreshing…' : 'Refresh report'}</Text>
          </Pressable>
        </View>
      )}
    </Screen>
  );
}
