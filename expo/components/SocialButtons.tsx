import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SOCIAL_LOGIN_ENABLED } from '../constants/features';
import { appleAvailable, signInWithApple, signInWithGoogle, visibleProviders, type SocialResult } from '../lib/socialAuth';
import { colors, fonts, radius, spacing } from '../constants/theme';

function GoogleMark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

/**
 * "Continue with Apple" (the system button, iPhone and iPad) and "Continue with Google". Renders nothing unless
 * EXPO_PUBLIC_SOCIAL_LOGIN is "true". Google is shown on iOS only alongside Apple (App Store guideline 4.8).
 * After a sign-in the root layout takes over: a new account goes to onboarding, and the others go home.
 */
export function SocialButtons() {
  const [appleOk, setAppleOk] = useState(false);
  const [busy, setBusy] = useState<'apple' | 'google' | null>(null);
  const [AppleButton, setAppleButton] = useState<null | { Component: typeof import('expo-apple-authentication').AppleAuthenticationButton; type: number; style: number }>(null);

  useEffect(() => {
    if (!SOCIAL_LOGIN_ENABLED) return;
    let alive = true;
    appleAvailable().then(async (ok) => {
      if (!alive) return;
      setAppleOk(ok);
      if (ok) {
        const Apple = await import('expo-apple-authentication');
        if (alive) setAppleButton({
          Component: Apple.AppleAuthenticationButton,
          type: Apple.AppleAuthenticationButtonType.CONTINUE,
          style: Apple.AppleAuthenticationButtonStyle.WHITE,
        });
      }
    });
    return () => { alive = false; };
  }, []);

  if (!SOCIAL_LOGIN_ENABLED) return null;
  const show = visibleProviders({ appleOk });
  if (!show.apple && !show.google) return null;

  async function run(which: 'apple' | 'google', fn: () => Promise<SocialResult>) {
    if (busy) return;
    setBusy(which);
    const result = await fn();
    setBusy(null);
    if (result.error) Alert.alert('Could not sign in', result.error);
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.divider}>
        <View style={styles.line} />
        <Text style={styles.or}>OR</Text>
        <View style={styles.line} />
      </View>
      {show.apple && AppleButton ? (
        <AppleButton.Component
          buttonType={AppleButton.type as never}
          buttonStyle={AppleButton.style as never}
          cornerRadius={radius.md}
          style={styles.apple}
          onPress={() => run('apple', signInWithApple)}
        />
      ) : null}
      {show.google ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue with Google"
          onPress={() => run('google', signInWithGoogle)}
          disabled={busy !== null}
          style={({ pressed }) => [styles.google, (pressed || busy !== null) && { opacity: 0.8 }]}
        >
          {busy === 'google' ? <ActivityIndicator color="#1F1F1F" /> : (
            <>
              <GoogleMark />
              <Text style={styles.googleText}>Continue with Google</Text>
            </>
          )}
        </Pressable>
      ) : null}
      {Platform.OS === 'ios' && show.apple && !AppleButton ? <ActivityIndicator color={colors.brandSky} /> : null}
      <Text style={[fonts.small, styles.note]}>New accounts add a role and date of birth next. Under 18s need a parent or guardian to confirm.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md, marginTop: spacing.md },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.navyBorder },
  or: { color: colors.textMuted, fontSize: 12, letterSpacing: 1 },
  apple: { height: 48, width: '100%' },
  google: {
    height: 48, backgroundColor: '#FFFFFF', borderRadius: radius.md, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: spacing.md,
  },
  googleText: { color: '#1F1F1F', fontWeight: '600', fontSize: 16 },
  note: { textAlign: 'center' },
});
