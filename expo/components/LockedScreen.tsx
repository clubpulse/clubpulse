// Shown over the app while the server says this account is locked. Same words as the website (LockedAccount).
// Sign out and Profile stay reachable; nothing else is.

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../hooks/useAuth';
import type { LockInfo } from '../hooks/useLock';
import { colors, display, fonts, radius, spacing } from '../constants/theme';

export function LockedScreen({ lock, onCheckAgain }: { lock: LockInfo; onCheckAgain: () => void }) {
  const { signOut } = useAuth();
  const router = useRouter();
  const s = lock.safeguarding;
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body} accessibilityLiveRegion="polite">
        <Text style={styles.title} accessibilityRole="header">Your account is locked for now</Text>
        {!!lock.message && <Text style={fonts.regular}>{lock.message}</Text>}
        {s && (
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
  btn: { borderRadius: radius.md, paddingVertical: 11, paddingHorizontal: 18 },
  ghost: { backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  btnText: { fontSize: 14, fontWeight: '700' },
});
