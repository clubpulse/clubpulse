// Player Report: a coaching note from the last 10 matches.
// Same route as the website (POST /api/analysis/player-report). The model stays on the server.
// Phase 10B: presentation only. The request, the model call on the server and every field shown are unchanged.

import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { Btn, FigureRow, Figure, Notice, Panel, SectionLabel, StatusTag, WsPage, type Tone } from '../components/workspaces/Kit';
import { colors } from '../constants/theme';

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

const RATING: Record<Rating, { label: string; tone: Tone }> = {
  excellent: { label: 'Excellent form', tone: 'good' },
  good: { label: 'Good form', tone: 'good' },
  average: { label: 'Average form', tone: 'warn' },
  poor: { label: 'Needs work', tone: 'warn' },
};
const TREND: Record<Trend, { label: string; tone: Tone }> = {
  rising: { label: 'Rising', tone: 'good' },
  steady: { label: 'Steady', tone: 'neutral' },
  falling: { label: 'Falling', tone: 'warn' },
};

const Body = ({ children }: { children: string }) => <Text style={{ fontSize: 15, lineHeight: 22, color: colors.text }}>{children}</Text>;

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
    <WsPage title="Player Report" intro={`A coaching note from your last ${matches || 10} matches.`}>
      {!report && (
        <Panel>
          <Text style={{ fontSize: 17, fontWeight: '700', color: colors.white }}>Get your performance breakdown</Text>
          <Text style={{ fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.78)' }}>Strengths, what to work on, and one target for next time. Generated when you ask, from matches you have logged.</Text>
          <Btn kind="primary" label="Generate my report" onPress={generate} busy={loading} />
        </Panel>
      )}

      {!!error && (
        <View style={{ gap: 8 }}>
          <Notice tone="bad">{error}</Notice>
          {noMatches && <Btn label="Log a game" onPress={() => router.push({ pathname: '/web', params: { path: '/log-performance', title: 'Log Game' } })} />}
        </View>
      )}

      {report && rating && trend && (
        <>
          <FigureRow>
            <Figure label="Matches" value={matches} />
            <View style={{ flex: 2, padding: 12, gap: 8, justifyContent: 'center' }}>
              <StatusTag label={rating.label} tone={rating.tone} />
              <StatusTag label={`Trend: ${trend.label}`} tone={trend.tone} />
            </View>
          </FigureRow>

          <Panel><Text style={{ fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.72)', letterSpacing: 0.6 }}>OVERALL</Text><Body>{report.summary}</Body></Panel>
          {!!report.battingAnalysis && <Panel><SectionLabel>Batting</SectionLabel><Body>{report.battingAnalysis}</Body></Panel>}
          {!!report.bowlingAnalysis && <Panel><SectionLabel>Bowling</SectionLabel><Body>{report.bowlingAnalysis}</Body></Panel>}
          <Panel accent="good"><SectionLabel>Strengths</SectionLabel>{report.keyStrengths.map((s) => <Body key={s}>{s}</Body>)}</Panel>
          <Panel accent="warn"><SectionLabel>Focus</SectionLabel>{report.focusAreas.map((s) => <Body key={s}>{s}</Body>)}</Panel>
          <Panel accent="info"><SectionLabel>Next target</SectionLabel><Text style={{ fontSize: 15, lineHeight: 22, fontWeight: '700', color: colors.white }}>{report.nextMatchTarget}</Text></Panel>

          <Btn label="Refresh report" onPress={generate} busy={loading} />
        </>
      )}
    </WsPage>
  );
}
