// Shown by the root layout (not a route) after a first Google or Apple sign-in: roles, then a date of birth the person types in themselves (never
// taken from the provider), and a parent or guardian email when they are under 18. The server saves it and sends the
// same guardian confirmation as an email sign-up; the account lock still holds an under-18 until a parent says yes.
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../lib/api';
import { isPlausibleIso, isUnder18, looksLikeEmail, parseDobInput } from '../lib/dob';
import { colors, display, fonts, radius, spacing } from '../constants/theme';
import { VOLUNTEERS_ENABLED } from '../constants/features';

type Role = 'player' | 'volunteer' | 'parent' | 'coach';
const ALL_ROLES: { value: Role; label: string; desc: string }[] = [
  { value: 'player', label: 'Player', desc: 'I play cricket and want to earn Scores' },
  { value: 'volunteer', label: 'Volunteer', desc: 'I help run and support the game' },
  { value: 'parent', label: 'Parent', desc: "I follow my child's progress" },
  { value: 'coach', label: 'Coach', desc: 'I coach a team or squad' },
];

export function OnboardingScreen({ onDone }: { onDone?: () => void }) {
  const roleList = ALL_ROLES.filter((r) => r.value !== 'volunteer' || VOLUNTEERS_ENABLED);
  const [roles, setRoles] = useState<Role[]>(['player']);
  const [dobText, setDobText] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const dob = parseDobInput(dobText);
  const under18 = isPlausibleIso(dob) && isUnder18(dob);

  const toggle = (role: Role) => setRoles((cur) => (cur.includes(role) ? cur.filter((r) => r !== role) : [...cur, role]));

  async function save() {
    if (roles.length === 0) { Alert.alert('Choose a role', 'Pick at least one way you will use SHIFTUP.'); return; }
    if (!isPlausibleIso(dob)) { Alert.alert('Date of birth', 'Enter your date of birth as a real date, for example 31/12/1990.'); return; }
    if (under18 && !looksLikeEmail(guardianEmail)) { Alert.alert('Parent or guardian', 'Under 18s need a parent or guardian email address.'); return; }
    setSaving(true);
    try {
      const res = await api<{ ok: boolean; guardianEmailSent: boolean }>('/api/account/onboarding', {
        method: 'POST',
        body: { roles, dateOfBirth: dob, ...(under18 ? { guardianEmail: guardianEmail.trim() } : {}) },
      });
      if (under18 && !res.guardianEmailSent) {
        Alert.alert('Saved', 'Your details are saved, but the confirmation email could not be sent. You can send it again from the next screen.');
      }
      onDone?.();
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.logo}>One more step</Text>
          <Text style={[fonts.small, { textAlign: 'center', marginBottom: spacing.lg }]}>How will you use SHIFTUP? Select all that apply.</Text>

          {roleList.map((r) => {
            const selected = roles.includes(r.value);
            return (
              <Pressable key={r.value} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => toggle(r.value)} disabled={saving}
                style={[styles.role, selected && styles.roleOn]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.roleLabel}>{r.label}</Text>
                  <Text style={fonts.small}>{r.desc}</Text>
                </View>
                <View style={[styles.dot, selected && styles.dotOn]} />
              </Pressable>
            );
          })}

          <TextInput value={dobText} onChangeText={setDobText} placeholder="Date of birth (DD/MM/YYYY)" placeholderTextColor={colors.textMuted}
            keyboardType="numbers-and-punctuation" autoComplete="birthdate-full" maxLength={10} style={styles.input} />
          <Text style={fonts.small}>We ask for this ourselves and do not take it from Google or Apple. It decides which safeguards apply to your account.</Text>
          {under18 ? (
            <>
              <TextInput value={guardianEmail} onChangeText={setGuardianEmail} placeholder="Parent or guardian email" placeholderTextColor={colors.textMuted}
                autoCapitalize="none" autoComplete="email" keyboardType="email-address" autoCorrect={false} spellCheck={false} style={styles.input} />
              <Text style={fonts.small}>We email them a link to confirm your account. It stays limited until they do.</Text>
            </>
          ) : null}

          <Pressable onPress={save} disabled={saving} style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}>
            {saving ? <ActivityIndicator color={colors.navy} /> : <Text style={styles.buttonText}>Continue</Text>}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.navy },
  container: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  logo: { color: colors.white, fontFamily: display.heavy, fontSize: 28, textAlign: 'center' },
  role: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.navyBorder, backgroundColor: colors.navyLight },
  roleOn: { borderColor: colors.gold, backgroundColor: colors.goldDim },
  roleLabel: { color: colors.white, fontWeight: '700', fontSize: 16 },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: colors.textSubtle },
  dotOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  input: {
    backgroundColor: colors.navyLight, color: colors.white, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.navyBorder, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg, fontSize: 16,
  },
  button: { backgroundColor: colors.gold, borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: 'center', marginTop: spacing.sm },
  buttonText: { color: colors.navy, fontWeight: '700', fontSize: 16 },
});
