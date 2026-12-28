// What an under-18 sees on the Community tab: it is for senior players only, so they share with a parent instead.
// The Community pages and the API still refuse them; this screen only explains and offers the share.

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '../lib/api';
import { GlowCard } from './Magic';
import { MotionIcon } from './MotionIcon';
import { colors, display, fonts, radius, spacing } from '../constants/theme';

export function JuniorCommunity({ tint }: { tint: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [note, setNote] = useState('');

  const share = async () => {
    setState('busy');
    try {
      const res = await api<{ ok: boolean; amount?: number; already?: boolean }>('/api/home/share-parent', { method: 'POST' });
      setNote(res.already ? 'Already shared today. Come back tomorrow.' : res.amount ? `Shared with your parent. +${res.amount} Scores.` : 'Shared with your parent.');
      setState('done');
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Could not share just now.');
      setState('error');
    }
  };

  return (
    <GlowCard tint={tint}>
      <MotionIcon name="lock-closed" color={tint} size={32} />
      <Text style={styles.title} accessibilityRole="header">Senior Community</Text>
      <Text style={[fonts.regular, { lineHeight: 22 }]}>The senior Community is not open to junior accounts. Share with your parent instead.</Text>
      <Pressable onPress={share} disabled={state === 'busy' || state === 'done'} accessibilityRole="button"
        style={({ pressed }) => [styles.btn, { backgroundColor: tint }, (state === 'busy' || state === 'done') && { opacity: 0.6 }, pressed && { opacity: 0.85 }]}>
        <Text style={styles.btnText}>{state === 'busy' ? 'Sharing…' : 'Share with parent'}</Text>
      </Pressable>
      {!!note && <Text style={[fonts.small, { marginTop: spacing.sm }]} accessibilityLiveRegion="polite">{note}</Text>}
    </GlowCard>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: display.heavy, fontSize: 24, color: colors.white, letterSpacing: -0.4, marginTop: spacing.sm, marginBottom: 6 },
  btn: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', borderRadius: radius.md, paddingHorizontal: 18, paddingVertical: 12, marginTop: spacing.lg },
  btnText: { fontSize: 14, fontWeight: '800', color: '#0A1024' },
});
