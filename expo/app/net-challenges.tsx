// Net Challenges (senior players, inside the Community): this week's challenges, your score and rank.

import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { StateNotice } from '../components/StateNotice';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import { CommunitySoon } from '../components/CommunitySoon';
import { COMMUNITY_ENABLED } from '../constants/features';
import { colors, fonts, spacing, tabularNums, v7 } from '../constants/theme';

type Challenge = { id: string; title: string; detail: string | null; unit: string; mine: number | null; rank: number | null; entries: number; top: number[] };

const CLOSED = /not open yet/i;

export default function NetChallenges() {
  // Flag off: coming soon, and do not call the challenges API.
  if (!COMMUNITY_ENABLED) return <CommunitySoon kind="challenges" />;
  return <LiveChallenges />;
}

function LiveChallenges() {
  const [list, setList] = useState<Challenge[] | null>(null);
  const [error, setError] = useState('');
  const [closed, setClosed] = useState(false);
  const [score, setScore] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    try { setList((await api<{ challenges: Challenge[] }>('/api/community/challenges')).challenges); setError(''); setClosed(false); }
    catch (e) {
      const message = e instanceof Error ? e.message : 'Could not load challenges.';
      if (CLOSED.test(message)) { setClosed(true); setError(''); return; }
      setError(message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const enter = async (id: string) => {
    const n = Number(score[id]);
    try { await api('/api/community/challenges', { method: 'POST', body: { challenge: id, score: n } }); setScore((s) => ({ ...s, [id]: '' })); await load(); }
    catch (e) {
      const message = e instanceof Error ? e.message : 'Could not save.';
      if (CLOSED.test(message)) { setClosed(true); return; }
      setError(message);
    }
  };

  if (closed) return <CommunitySoon kind="challenges" />;

  return (
    <Screen title="Net Challenges" intro="Set your best score in the nets. New challenges every week. For senior players." onRefresh={load}>
      {!list && !error && <StateNotice kind="loading" title="Loading this week's challenges" />}
      {!!error && <StateNotice kind="error" title="Challenges did not load" body={error} onRetry={load} />}
      {list?.length === 0 && <StateNotice kind="empty" title="No challenge is open this week" body="Check back on Monday." />}
      {list?.map((c) => (
        <GlowCard key={c.id} tint="#A78BFA">
          <Text style={fonts.title}>{c.title}</Text>
          {!!c.detail && <Text style={[fonts.small, { marginTop: 4, lineHeight: 19 }]}>{c.detail}</Text>}
          <Text style={[fonts.regular, tabularNums, { marginTop: spacing.sm }]}>{c.mine !== null ? `Your best: ${c.mine} ${c.unit}${c.rank ? ` · #${c.rank} of ${c.entries}` : ''}` : `${c.entries} entered so far`}</Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
            <TextInput value={score[c.id] ?? ''} onChangeText={(v) => setScore((s) => ({ ...s, [c.id]: v.replace(/[^0-9]/g, '') }))} keyboardType="number-pad" placeholder={c.unit} placeholderTextColor="rgba(255,255,255,0.72)" accessibilityLabel={`Your score for ${c.title}`}
              style={[tabularNums, { flex: 1, minHeight: 44, color: colors.white, borderWidth: 1, borderColor: v7.ruleStrong, borderRadius: 8, paddingHorizontal: 12 }]} />
            <Pressable onPress={() => enter(c.id)} disabled={!score[c.id]} accessibilityRole="button" accessibilityLabel={`Enter score for ${c.title}`} accessibilityState={{ disabled: !score[c.id] }} style={{ backgroundColor: '#A78BFA', borderRadius: 8, minHeight: 44, minWidth: 64, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', opacity: score[c.id] ? 1 : 0.5 }}>
              <Text style={{ fontWeight: '800', color: '#0A1024' }}>Enter</Text>
            </Pressable>
          </View>
        </GlowCard>
      ))}
    </Screen>
  );
}
