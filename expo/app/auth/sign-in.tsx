import { useRef, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActivityIndicator } from '../../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link } from 'expo-router';
import { Turnstile, type TurnstileHandle } from '../../components/Turnstile';
import { captchaRequired } from '../../lib/captcha';
import { useAuth } from '../../hooks/useAuth';
import { colors, fonts, radius, spacing } from '../../constants/theme';

export default function SignInScreen() {
  const { signIn } = useAuth();
  const captcha = useRef<TurnstileHandle>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const needsCaptcha = captchaRequired();

  async function submit() {
    if (!email.trim() || !password) return;
    if (needsCaptcha && !token) {
      Alert.alert('Please complete the check first');
      return;
    }
    setLoading(true);
    const { error } = await signIn(email.trim(), password, token);
    captcha.current?.reset();
    setLoading(false);
    if (error) Alert.alert('Could not sign in', error);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Image source={require('../../assets/brand/logo-horizontal.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="SHIFTUP" />
        <Text style={[fonts.small, { textAlign: 'center', marginBottom: spacing.xl }]}>Sign in to earn Scores</Text>

        <TextInput
          value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={colors.textMuted}
          autoCapitalize="none" autoComplete="email" keyboardType="email-address" autoCorrect={false} spellCheck={false} style={styles.input}
        />
        <TextInput
          value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor={colors.textMuted}
          secureTextEntry autoComplete="current-password" style={styles.input}
        />

        {needsCaptcha ? <Turnstile ref={captcha} onToken={setToken} /> : null}

        <Pressable onPress={submit} disabled={loading || (needsCaptcha && !token)} style={({ pressed }) => [styles.button, (loading || (needsCaptcha && !token)) && { opacity: 0.55 }, pressed && { opacity: 0.8 }]}>
          {loading ? <ActivityIndicator color={colors.navy} /> : <Text style={styles.buttonText}>Sign in</Text>}
        </Pressable>

        <Link href="/auth/forgot-password" style={styles.forgot}>Forgot your password?</Link>

        <View style={styles.footer}>
          <Text style={fonts.small}>New to SHIFTUP? </Text>
          <Link href="/auth/sign-up" style={{ color: '#10251E', fontWeight: '700' }}>Create an account</Link>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  logo: { width: 260, height: 66, alignSelf: 'center', marginBottom: spacing.sm },
  input: {
    backgroundColor: '#FFFFFF', color: colors.text, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.navyBorder, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg, fontSize: 16, minHeight: 52,
  },
  button: { backgroundColor: colors.gold, borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: 'center', justifyContent: 'center', minHeight: 52, marginTop: spacing.sm },
  buttonText: { color: colors.navy, fontWeight: '700', fontSize: 16 },
  forgot: { color: '#10251E', textAlign: 'center', marginTop: spacing.sm, fontSize: 14, paddingVertical: 12, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
});
