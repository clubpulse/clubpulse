// Analysis: the one clear fix from your latest clip, and your mark before and after. The fix becomes a drill in My plan.

import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import { colors, display, fonts, radius, spacing } from '../constants/theme';

type Fix = { empty: boolean; at?: string; mark?: number; before?: number | null; fixLabel?: string | null; fixScore?: number | null; fixBefore?: number | null; advice?: string | null };

export default function ClearFix() {
  const router = useRouter();
  const [fix, setFix] = useState<Fix | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setFix(await api<Fix>('/api/home/fix')); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your fix.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const change = fix?.mark != null && fix.before != null ? fix.mark - fix.before : null;
  return (
    <Screen title="My progress" onRefresh={load}>
      {!fix && !error && <ActivityIndicator size="large" color={colors.white} />}
      {!!error && <Text style={fonts.small}>{error}</Text>}
      {fix?.empty && (
        <GlowCard tint="#38BDF8">
          <Text style={fonts.title}>No clip yet</Text>
          <Text style={[fonts.small, { marginTop: 4 }]}>Film one clip and you get one clear fix.</Text>
          <Pressable onPress={() => router.push('/analyse')} accessibilityRole="button" style={btn('#38BDF8')}><Text style={btnText}>Film & report</Text></Pressable>
        </GlowCard>
      )}
      {fix && !fix.empty && (
        <>
          <GlowCard tint="#38BDF8">
            <Text style={fonts.small}>YOUR ONE FIX</Text>
            <Text style={{ fontFamily: display.heavy, fontSize: 26, color: colors.white, marginTop: 6 }}>{fix.fixLabel ?? 'Keep going'}</Text>
            {!!fix.advice && <Text style={[fonts.regular, { marginTop: spacing.sm, lineHeight: 22 }]}>{fix.advice}</Text>}
            <Pressable onPress={() => router.push('/academy-plan')} accessibilityRole="button" style={btn('#38BDF8')}><Text style={btnText}>Turn it into a drill</Text></Pressable>
          </GlowCard>
          <GlowCard tint="#34D399">
            <Text style={fonts.small}>BEFORE AND AFTER</Text>
            <Text style={{ fontFamily: display.heavy, fontSize: 30, color: colors.white, marginTop: 6 }}>{fix.before != null ? `${fix.before} → ${fix.mark}` : `${fix.mark}`}</Text>
            <Text style={[fonts.small, { marginTop: 4 }]}>
              {change === null ? 'This is your first clip of this kind. Film another to see the change.' : change > 0 ? `Up ${change} since your last clip.` : change < 0 ? `Down ${-change} since your last clip.` : 'Level with your last clip.'}
            </Text>
            {fix.fixBefore != null && fix.fixScore != null && <Text style={[fonts.small, { marginTop: 4 }]}>{fix.fixLabel}: {fix.fixBefore} → {fix.fixScore}</Text>}
          </GlowCard>
        </>
      )}
    </Screen>
  );
}
const btn = (bg: string) => ({ alignSelf: 'flex-start' as const, backgroundColor: bg, borderRadius: radius.md, minHeight: 44, justifyContent: 'center' as const, paddingHorizontal: 18, paddingVertical: 12, marginTop: spacing.md });
const btnText = { fontSize: 14, fontWeight: '800' as const, color: '#0A1024' };
