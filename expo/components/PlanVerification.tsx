// Status pill, coach notes and the "Get coach to verify" action for a practice plan. Mirrors the web plan page.

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../lib/api';
import { canSubmit, statusPill, TONES, type LinkedCoach, type PlanVerification as Verification } from '../lib/planStatus';
import { colors, fonts, radius, spacing } from '../constants/theme';

const dateText = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null);

export function PlanVerification({ verification, fromAi, coaches, onSent }: { verification: Verification; fromAi: boolean; coaches: LinkedCoach[]; onSent: () => void }) {
  const [pick, setPick] = useState(coaches[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pill = statusPill(verification.status, verification.coachName);
  const tone = TONES[pill.tone];
  const askable = !verification.madeByCoach && !!verification.id && canSubmit(verification.status);

  const send = async (coachId: string) => {
    setBusy(true);
    setError(null);
    try {
      await api('/api/academy/plan', { method: 'POST', body: { action: 'submit', planId: verification.id, coachId } });
      onSent();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not send the plan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.pill, { backgroundColor: tone.bg, borderColor: tone.border }]}>
          {verification.status === 'verified' && <Ionicons name="shield-checkmark-outline" size={14} color={tone.fg} />}
          <Text style={[styles.pillText, { color: tone.fg }]}>{pill.label}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'transparent' }]}>
          <Text style={[styles.pillText, { color: colors.white }]}>{verification.madeByCoach ? 'Made by your coach' : fromAi ? 'AI plan' : 'Library plan'}</Text>
        </View>
      </View>
      {pill.detail && (
        <Text style={fonts.small}>
          {pill.detail}
          {verification.status === 'verified' && dateText(verification.verifiedAt) ? ` on ${dateText(verification.verifiedAt)}` : ''}.
        </Text>
      )}
      {!!verification.coachNotes && verification.status !== 'draft' && <Text style={styles.coachNote}>{verification.coachNotes}</Text>}
      {verification.status === 'changes_requested' && <Text style={fonts.small}>Adjust your plan, or make a new one, then send it again.</Text>}
      {verification.status === 'pending_review' && <Text style={fonts.small}>Your coach will look at it soon. You can keep using it in the meantime.</Text>}

      {askable && coaches.length === 0 && (
        <Text style={fonts.small}>Once a coach is linked to you through a squad or a booked session, you can send your plan to them to check.</Text>
      )}
      {askable && coaches.length === 1 && (
        <Pressable accessibilityRole="button" onPress={() => send(coaches[0].id)} disabled={busy} style={[styles.primary, busy && { opacity: 0.5 }]}>
          <Text style={styles.primaryText}>{busy ? 'Sending' : `Get ${coaches[0].name} to verify`}</Text>
        </Pressable>
      )}
      {askable && coaches.length > 1 && (
        <>
          <Text style={styles.label}>Choose a coach</Text>
          <View style={styles.row}>
            {coaches.map((c) => (
              <Pressable accessibilityRole="button" key={c.id} onPress={() => setPick(c.id)} style={[styles.chip, pick === c.id && styles.chipOn]}>
                <Text style={[styles.chipText, pick === c.id && { color: colors.ink }]}>{c.name}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable accessibilityRole="button" onPress={() => send(pick)} disabled={busy || !pick} style={[styles.primary, (busy || !pick) && { opacity: 0.5 }]}>
            <Text style={styles.primaryText}>{busy ? 'Sending' : 'Get coach to verify'}</Text>
          </Pressable>
        </>
      )}
      {error && <Text style={{ color: '#F8509A', fontSize: 13 }}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.navyLight, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.navyBorder, padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 12, fontWeight: '700' },
  coachNote: { color: colors.white, fontSize: 14, lineHeight: 20, borderLeftWidth: 3, borderLeftColor: '#2DD4BF', paddingLeft: 12 },
  label: { color: colors.textMuted as string, fontSize: 13, fontWeight: '700' },
  chip: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.navyBorder, paddingHorizontal: 14, paddingVertical: 12, minHeight: 44, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '700' },
  primary: { backgroundColor: colors.gold, borderRadius: radius.md, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  primaryText: { color: colors.ink, fontSize: 15, fontWeight: '800' },
});
