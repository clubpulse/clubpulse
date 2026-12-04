// Shown over the app while the server says this account is locked. Same words as the website (LockedAccount).
// Sign out and Profile stay reachable; nothing else is. A missing date of birth, or a parent email when that
// is why the account is locked, can be sent from here. Both stay open while the account is locked.

import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../hooks/useAuth';
import type { LockInfo } from '../hooks/useLock';
import { api } from '../lib/api';
import { isPlausibleIso, isUnder13, looksLikeEmail, parseDobInput } from '../lib/dob';
import { colors, display, fonts, radius, spacing } from '../constants/theme';

function DobEntry({ onSaved }: { onSaved: () => void }) {
  const [text, setText] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const iso = parseDobInput(text);
  const under13 = isPlausibleIso(iso) && isUnder13(iso);

  async function save() {
    if (!isPlausibleIso(iso)) {
      setError('Enter your date of birth as a real date, for example 31/12/1990.');
      return;
    }
    if (under13 && !looksLikeEmail(guardianEmail)) {
      setError('Under 13s need a parent or guardian email address.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api('/api/account/date-of-birth', { method: 'POST', body: { dob: iso, ...(under13 ? { guardianEmail: guardianEmail.trim() } : {}) } });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save your date of birth.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <TextInput value={text} onChangeText={setText} placeholder="Date of birth (DD/MM/YYYY)" placeholderTextColor={colors.textMuted}
        keyboardType="numbers-and-punctuation" autoComplete="birthdate-full" maxLength={10} style={styles.input} />
      {under13 ? (
        <TextInput value={guardianEmail} onChangeText={setGuardianEmail} placeholder="Parent or guardian email" placeholderTextColor={colors.textMuted}
          autoCapitalize="none" autoComplete="email" keyboardType="email-address" autoCorrect={false} style={styles.input} />
      ) : null}
      {error ? <Text style={{ color: '#f87171' }}>{error}</Text> : null}
      <Pressable onPress={save} disabled={saving} accessibilityRole="button" style={[styles.btn, { backgroundColor: colors.white, alignSelf: 'flex-start' }]}>
        {saving ? <ActivityIndicator color="#04091A" /> : <Text style={[styles.btnText, { color: '#04091A' }]}>Save</Text>}
      </Pressable>
    </View>
  );
}

function ParentEmailEntry({ onSaved }: { onSaved: () => void }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [saving, setSaving] = useState(false);

  async function send() {
    if (!looksLikeEmail(email)) {
      setError('Under 18s need a parent or guardian email address.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api('/api/account/guardian-consent', { method: 'POST', body: { email: email.trim() } });
      setSent(true);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The confirmation email could not be sent. Try again in a moment.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <TextInput value={email} onChangeText={setEmail} placeholder="Parent or guardian email" placeholderTextColor={colors.textMuted}
        autoCapitalize="none" autoComplete="email" keyboardType="email-address" autoCorrect={false} style={styles.input} />
      {error ? <Text style={{ color: '#f87171' }}>{error}</Text> : null}
      {sent ? <Text style={fonts.small}>We have emailed them a confirmation link.</Text> : null}
      <Pressable onPress={send} disabled={saving || !email.trim()} accessibilityRole="button" style={[styles.btn, { backgroundColor: colors.white, alignSelf: 'flex-start' }]}>
        {saving ? <ActivityIndicator color="#04091A" /> : <Text style={[styles.btnText, { color: '#04091A' }]}>Send</Text>}
      </Pressable>
    </View>
  );
}

export function LockedScreen({ lock, onCheckAgain }: { lock: LockInfo; onCheckAgain: () => void }) {
  const { signOut } = useAuth();
  const router = useRouter();
  const s = lock.safeguarding;
  const needsDob = lock.reason === 'needs_dob';
  const needsParent = lock.reason === 'needs_parent';
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body} accessibilityLiveRegion="polite">
        <Text style={styles.title} accessibilityRole="header">{needsDob ? 'Add your date of birth' : 'Your account is locked for now'}</Text>
        {!!lock.message && <Text style={fonts.regular}>{lock.message}</Text>}
        {needsDob ? <DobEntry onSaved={onCheckAgain} /> : null}
        {needsParent ? <ParentEmailEntry onSaved={onCheckAgain} /> : null}
        {!needsDob && s && (
          <Text style={[fonts.small, { lineHeight: 19 }]}>
            If you are not linked to a club, {s.organisation} looks after your safeguarding: {s.lead} (lead) and {s.deputy} (deputy).
          </Text>
        )}
        <Text style={[fonts.small, { lineHeight: 19 }]}>If a child is in immediate danger, call 999.</Text>
        <View style={styles.buttons}>
          <Pressable onPress={onCheckAgain} accessibilityRole="button" style={[styles.btn, { backgroundColor: colors.white }]}>
            <Text style={[styles.btnText, { color: '#04091A' }]}>Check again</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/(tabs)/profile')} accessibilityRole="button" style={[styles.btn, styles.ghost]}>
            <Text style={[styles.btnText, { color: colors.white }]}>Profile</Text>
          </Pressable>
          <Pressable onPress={() => signOut()} accessibilityRole="button" style={[styles.btn, styles.ghost]}>
            <Text style={[styles.btnText, { color: colors.white }]}>Sign out</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, padding: spacing.xl, gap: spacing.md, justifyContent: 'center' },
  title: { fontFamily: display.heavy, fontSize: 26, color: colors.white, letterSpacing: -0.4 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.lg },
  input: {
    backgroundColor: 'rgba(255,255,255,0.08)', color: colors.white, borderRadius: radius.md, borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)', paddingHorizontal: spacing.lg, paddingVertical: 12, fontSize: 16,
  },
  btn: { borderRadius: radius.md, paddingVertical: 11, paddingHorizontal: 18 },
  ghost: { backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  btnText: { fontSize: 14, fontWeight: '700' },
});
