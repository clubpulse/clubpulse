import { useRef, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActivityIndicator } from '../../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { PRIVACY_URL, TERMS_URL } from '../../constants/features';
import { Turnstile, type TurnstileHandle } from '../../components/Turnstile';
import { captchaRequired } from '../../lib/captcha';
import { useAuth } from '../../hooks/useAuth';
import { colors, fonts, radius, spacing } from '../../constants/theme';
import { isPlausibleIso, isUnder18, looksLikeEmail, parseDobInput } from '../../lib/dob';

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const router = useRouter();
  const captcha = useRef<TurnstileHandle>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [dobText, setDobText] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const needsCaptcha = captchaRequired();

  const dob = parseDobInput(dobText);
  const under18 = isPlausibleIso(dob) && isUnder18(dob);

  async function submit() {
    if (!fullName.trim() || !email.trim() || password.length < 8) {
      Alert.alert('Check your details', 'Enter your name, email and a password of at least 8 characters.');
      return;
    }
    if (!/^[+()\d][\d\s()+-]{6,}$/.test(phone.trim())) {
      Alert.alert('Phone', 'Enter a phone number we can reach you on.');
      return;
    }
    if (!isPlausibleIso(dob)) {
      Alert.alert('Date of birth', 'Enter your date of birth as a real date, for example 31/12/1990.');
      return;
    }
    if (under18 && !looksLikeEmail(guardianEmail)) {
      Alert.alert('Parent or guardian', 'Under 18s need a parent or guardian email address.');
      return;
    }
    if (needsCaptcha && !token) {
      Alert.alert('Please complete the check first');
      return;
    }
    setLoading(true);
    const { error, needsConfirmation } = await signUp(email.trim(), password, fullName, dob, phone.trim(), under18 ? guardianEmail : undefined, token);
    captcha.current?.reset();
    setLoading(false);

    if (error) {
      Alert.alert('Could not create account', error);
      return;
    }
    if (needsConfirmation) {
      Alert.alert('Check your email', 'We sent you a link to confirm your account. Confirm it, then sign in here.');
      router.replace('/auth/sign-in');
    }
    // Otherwise a session now exists and the root layout moves us into the app
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Image source={require('../../assets/brand/logo-horizontal.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="SHIFTUP" />
          <Text style={[fonts.small, { textAlign: 'center', marginBottom: spacing.xl }]}>Create your account</Text>

          <TextInput value={fullName} onChangeText={setFullName} placeholder="Full name" placeholderTextColor={colors.textMuted}
            autoComplete="name" style={styles.input} />
          <TextInput value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={colors.textMuted}
            autoCapitalize="none" autoComplete="email" keyboardType="email-address" autoCorrect={false} spellCheck={false} style={styles.input} />
          <TextInput value={phone} onChangeText={setPhone} placeholder="Phone" placeholderTextColor={colors.textMuted}
            autoComplete="tel" keyboardType="phone-pad" style={styles.input} />
          <TextInput value={dobText} onChangeText={setDobText} placeholder="Date of birth (DD/MM/YYYY)" placeholderTextColor={colors.textMuted}
            keyboardType="numbers-and-punctuation" autoComplete="birthdate-full" maxLength={10} style={styles.input} />
          {under18 && (
            <TextInput value={guardianEmail} onChangeText={setGuardianEmail} placeholder="Parent or guardian email" placeholderTextColor={colors.textMuted}
              autoCapitalize="none" autoComplete="email" keyboardType="email-address" autoCorrect={false} spellCheck={false} style={styles.input} />
          )}
          <TextInput value={password} onChangeText={setPassword} placeholder="Password (8+ characters)" placeholderTextColor={colors.textMuted}
            secureTextEntry autoComplete="new-password" style={styles.input} />

          {needsCaptcha ? <Turnstile ref={captcha} onToken={setToken} /> : null}

          <Pressable onPress={submit} disabled={loading || (needsCaptcha && !token)} style={({ pressed }) => [styles.button, (loading || (needsCaptcha && !token)) && { opacity: 0.55 }, pressed && { opacity: 0.8 }]}>
            {loading ? <ActivityIndicator color={colors.navy} /> : <Text style={styles.buttonText}>Create account</Text>}
          </Pressable>

          {PRIVACY_URL && TERMS_URL && (
            <Text style={[fonts.small, { textAlign: 'center', marginTop: 12 }]}>
              By creating an account you agree to our{' '}
              <Text style={{ color: '#10251E', fontWeight: '700' }} onPress={() => WebBrowser.openBrowserAsync(TERMS_URL!)}>terms of use</Text> and{' '}
              <Text style={{ color: '#10251E', fontWeight: '700' }} onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL!)}>privacy policy</Text>.
            </Text>
          )}

          <View style={styles.footer}>
            <Text style={fonts.small}>Already have an account? </Text>
            <Link href="/auth/sign-in" style={{ color: '#10251E', fontWeight: '700' }}>Sign in</Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  logo: { width: 260, height: 66, alignSelf: 'center', marginBottom: spacing.sm },
  input: {
    backgroundColor: '#FFFFFF', color: colors.text, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.navyBorder, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg, fontSize: 16, minHeight: 52,
  },
  button: { backgroundColor: colors.gold, borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: 'center', justifyContent: 'center', minHeight: 52, marginTop: spacing.sm },
  buttonText: { color: colors.navy, fontWeight: '700', fontSize: 16 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
});
