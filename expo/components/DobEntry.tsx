// The date of birth entry: DD/MM/YYYY, a real-date check, and a parent or guardian email for under 13s. Saved once through
// POST /api/account/date-of-birth; the server holds the rules. Used on the locked screen, the Community screens and Profile.

import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActivityIndicator } from './LogoLoader';
import { api } from '../lib/api';
import { isPlausibleIso, isUnder13, looksLikeEmail, parseDobInput } from '../lib/dob';
import { colors, radius, spacing } from '../constants/theme';

export function DobEntry({ onSaved }: { onSaved: () => void }) {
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
        {saving ? <ActivityIndicator color="#0A1024" /> : <Text style={[styles.btnText, { color: '#0A1024' }]}>Save</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    backgroundColor: 'rgba(255,255,255,0.08)', color: colors.white, borderRadius: radius.md, borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)', paddingHorizontal: spacing.lg, paddingVertical: 12, fontSize: 16, minHeight: 48,
  },
  btn: { borderRadius: radius.md, minHeight: 48, justifyContent: 'center', paddingHorizontal: 20 },
  btnText: { fontSize: 14, fontWeight: '700' },
});
