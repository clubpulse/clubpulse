// Wellness: the 3-tap daily check-in (sleep, mood, soreness) and one line of advice. Saved as today's readiness.
// The check-in has no stress question, so stress is saved as the neutral middle score (3).
// There is no Save button: the last tap saves, so the privacy notice must be accurate before any tap.

import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import { WellnessPrivacyHold } from '../components/WellnessPrivacyHold';
import { summary } from '../lib/wellness';
import { colors, fonts, radius, spacing } from '../constants/theme';
import { useRoles } from '../hooks/useRoles';
import { canSubmitWellness, checkinNoticeFor, wellnessPrivacyStatus } from '../lib/wellnessPrivacy';

const QUESTIONS = [
  { key: 'sleep', label: 'How did you sleep?', options: [['Great', 5], ['OK', 3], ['Poor', 1]] },
  { key: 'mood', label: 'How is your mood?', options: [['Good', 5], ['OK', 3], ['Low', 1]] },
  { key: 'soreness', label: 'How do your legs feel?', options: [['Fresh', 5], ['A bit sore', 3], ['Very sore', 1]] },
] as const;
type Key = (typeof QUESTIONS)[number]['key'];

export default function CheckIn() {
  const { isJunior, juniorKnown, loading, error, signedIn, refresh } = useRoles();
  const privacy = wellnessPrivacyStatus({ loading, error, juniorKnown, isJunior, signedIn });
  const notice = checkinNoticeFor(privacy);
  const ready = canSubmitWellness(privacy);
  const [a, setA] = useState<Partial<Record<Key, number>>>({});
  const [line, setLine] = useState('');
  const [note, setNote] = useState('');
  const done = QUESTIONS.every((q) => typeof a[q.key] === 'number');

  const pick = async (key: Key, v: number) => {
    if (!ready) return;
    const next = { ...a, [key]: v };
    setA(next);
    if (!QUESTIONS.every((q) => typeof next[q.key] === 'number')) return;
    try {
      await api('/api/wellness/readiness', { method: 'POST', body: { sleep: next.sleep, mood: next.mood, soreness: next.soreness, stress: 3 } });
      setLine(summary({ sleep: next.sleep!, mood: next.mood!, soreness: next.soreness!, stress: 3 }));
      setNote('');
    } catch (e) { setNote(e instanceof Error ? e.message : 'Could not save your check-in.'); }
  };

  return (
    <Screen title="Daily check-in" intro={ready ? `Three taps. ${notice}` : notice}>
      {!ready && <WellnessPrivacyHold status={privacy} notice={notice} onRetry={() => { void refresh(); }} />}
      {ready && QUESTIONS.map((q) => (
        <GlowCard key={q.key} tint="#F472B6">
          <Text style={fonts.title}>{q.label}</Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' }}>
            {q.options.map(([label, v]) => {
              const on = a[q.key] === v;
              return (
                <Pressable key={label} onPress={() => pick(q.key, v)} accessibilityRole="button" accessibilityState={{ selected: on }}
                  style={{ minHeight: 44, justifyContent: 'center', borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: on ? '#F472B6' : '#FFFFFF', borderWidth: 1, borderColor: on ? '#F472B6' : 'rgba(16,18,17,0.22)' }}>
                  <Text style={{ fontWeight: '700', color: on ? '#0A1024' : colors.text }}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </GlowCard>
      ))}
      {ready && done && !!line && (
        <GlowCard tint="#34D399"><Text style={fonts.title} accessibilityLiveRegion="polite">{line}</Text></GlowCard>
      )}
      {!!note && <Text style={[fonts.small, { color: colors.danger }]} accessibilityRole="alert">{note}</Text>}
    </Screen>
  );
}
