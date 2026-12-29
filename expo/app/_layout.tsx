import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../hooks/useAuth';
import { usePushNotifications } from '../hooks/usePushNotifications';
// Imported for its side effect too: it defines the background task, which must exist as soon
// as the JS loads because the OS can start the app headless just to run it.
import { registerStepsBackgroundSync } from '../lib/backgroundSync';
import { useFonts } from 'expo-font';
import { BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed/600SemiBold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed/800ExtraBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useLock } from '../hooks/useLock';
import { LockedScreen } from '../components/LockedScreen';
import { AppHeader } from '../components/AppHeader';
import { Wide } from '../components/Wide';
import { colors } from '../constants/theme';
import { OpeningAnimation } from '../components/OpeningAnimation';

// Every screen opened from a tab gets the app's own top bar with a back button (AppHeader)
const screen = (title: string) => ({
  headerShown: true,
  title,
  // Swiping in from the left edge goes back, as it does everywhere else on an iPhone
  gestureEnabled: true,
  header: (props: React.ComponentProps<typeof AppHeader>) => <AppHeader {...props} />,
});

// Sends signed-out users to sign-in and signed-in users away from the auth screens
function AuthGate() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // Whether the server has locked this account. Always "not locked" while the server's switch is off.
  const { lock, refresh: refreshLock } = useLock(!!session);
  // Profile stays open on a locked account, so a person can reach it and sign out
  const onProfile = segments[0] === '(tabs)' && (segments as string[])[1] === 'profile';

  // Register push notifications once authenticated
  usePushNotifications(!!session, !!lock);

  // Keep steps syncing while the app is closed, for signed-in users only
  useEffect(() => {
    if (session) registerStepsBackgroundSync();
  }, [session]);

  useEffect(() => {
    if (loading) return;
    const inAuthGroup = segments[0] === 'auth';
    // The emailed reset link signs the person in and then asks for a new password, so this
    // screen has to stay put on both sides of that sign-in
    if (segments[0] === 'reset-password') return;
    if (!session && !inAuthGroup) router.replace('/auth/sign-in');
    else if (session && inAuthGroup) router.replace('/');
  }, [session, loading, segments, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.forest} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      // On a wide screen (an iPad, or a phone on its side) each page sits in a centred column and
      // the top bar stays full width. The tabs centre their own pages so the tab bar can run
      // edge to edge, and website pages keep the whole width because they lay themselves out.
      screenLayout={({ children, route }) =>
        route.name === '(tabs)' ? <>{children}</> : <Wide full={route.name === 'web'}>{children}</Wide>}
    >
      <Stack.Screen name="(tabs)" options={{ title: 'Home' }} />
      <Stack.Screen name="auth" />
      <Stack.Screen name="reset-password" />
      <Stack.Screen name="sporting-soul" options={screen('My Sporting Soul')} />
      <Stack.Screen name="safeguarding" options={screen('Safeguarding')} />
      <Stack.Screen name="launch-scores" options={screen('Scores')} />
      <Stack.Screen name="clear-fix" options={screen('My progress')} />
      <Stack.Screen name="checkin" options={screen('Daily check-in')} />
      <Stack.Screen name="ask-coach" options={screen('Ask my coach')} />
      <Stack.Screen name="replay" options={screen('3D replay')} />
      <Stack.Screen name="quiz" options={screen('Quick quiz')} />
      <Stack.Screen name="report-concern" options={screen('Report a concern')} />
      <Stack.Screen name="safeguarding-queue" options={screen('Safeguarding queue')} />
      <Stack.Screen name="my-students" options={screen('My students')} />
      <Stack.Screen name="coach-chat" options={screen('Ask my coach')} />
      <Stack.Screen name="net-challenges" options={screen('Net Challenges')} />
      <Stack.Screen name="parent-controls" options={screen('Consent and safety')} />
      <Stack.Screen name="coach/[id]" options={screen('Coach')} />
      <Stack.Screen name="post-shift" options={screen('Post a shift')} />
      <Stack.Screen name="register-child" options={screen('Add a child')} />
      <Stack.Screen name="junior/[id]" options={screen('Junior')} />
      <Stack.Screen name="academy" options={screen('Academy')} />
      <Stack.Screen name="academy-plan" options={screen('My practice plan')} />
      <Stack.Screen name="academy-progress" options={screen('Academy progress')} />
      <Stack.Screen name="academy-pathways" options={screen('Skill pathways')} />
      <Stack.Screen name="academy-pathway" options={screen('Pathway')} />
      <Stack.Screen name="academy-coach" options={screen('Coach desk')} />
      <Stack.Screen name="academy-junior" options={screen('Junior Academy')} />
      <Stack.Screen name="qualifications" options={screen('Qualifications')} />
      <Stack.Screen name="scores-games" options={screen('Daily Scores')} />
      <Stack.Screen name="warmup/fitness" options={screen('Fitness basics')} />
      <Stack.Screen name="lesson/[id]" options={screen('Lesson')} />
      <Stack.Screen name="analyse" options={screen('Analyse')} />
      <Stack.Screen name="web" options={screen('SHIFTUP')} />
      <Stack.Screen name="xi" options={screen('The XI Fantasy')} />
      <Stack.Screen name="rewards" options={screen('Rewards')} />
      <Stack.Screen name="badges" options={screen('Honours Board')} />
      <Stack.Screen name="auction-room" options={screen('Auction Room')} />
      <Stack.Screen name="store" options={screen('Store')} />
      <Stack.Screen name="odds" options={screen('Prize odds')} />
      <Stack.Screen name="deals" options={screen('Deals and discounts')} />
      <Stack.Screen name="scratch-cards" options={screen('Scratch cards')} />
      <Stack.Screen name="knowledge/[game]" options={screen('Game')} />
      <Stack.Screen name="season-manager" options={screen('Season Manager')} />
      <Stack.Screen name="scratch-rules" options={screen('Scratch card rules')} />
      <Stack.Screen name="scratch-card/[type]" options={screen('Scratch card')} />
      <Stack.Screen name="role/[role]" options={screen('My page')} />
      <Stack.Screen name="player-progress" options={screen('Form Guide')} />
      <Stack.Screen name="development" options={screen('Development')} />
      <Stack.Screen name="player-report" options={screen('Player Report')} />
      <Stack.Screen name="my-progress" options={screen('My Progress')} />
      <Stack.Screen name="warmup/[section]" options={screen('Warm-Up')} />
      <Stack.Screen name="warmup/item/[id]" options={screen('Warm-Up')} />
      <Stack.Screen name="warmup/support" options={screen('Talk to someone')} />
      <Stack.Screen name="warmup/routine" options={screen('My Routine')} />
      <Stack.Screen name="warmup/readiness" options={screen('Readiness check-in')} />
      <Stack.Screen name="warmup/recovery" options={screen('Recovery log')} />
      <Stack.Screen name="academy-certificate" options={screen('Certificate')} />
      <Stack.Screen name="community/sessions" options={screen('Nets and Games')} />
      <Stack.Screen name="community/feed" options={screen('Feed')} />
      <Stack.Screen name="community/partnerships" options={screen('Partnerships')} />
      <Stack.Screen name="community/nearby" options={screen('Partnerships')} />
      <Stack.Screen name="community/club-page" options={screen('Club Page')} />
      <Stack.Screen name="community/shortages" options={screen('Looking for players')} />
      <Stack.Screen name="community/clubs-nearby" options={screen('Club Pages')} />
      <Stack.Screen name="community/notifications" options={screen('Notifications')} />
      <Stack.Screen name="community/connections" options={screen('Partnerships')} />
      <Stack.Screen name="community/approvals" options={screen('Parent approvals')} />
      <Stack.Screen name="community/find-coach" options={screen('Find a Coach')} />
      <Stack.Screen name="community/points" options={screen('Points Table')} />
      <Stack.Screen name="community/profile" options={screen('Player Card')} />
      <Stack.Screen name="community/chat/[id]" options={screen('Messages')} />
    </Stack>
    {lock && !onProfile && (
      <View style={StyleSheet.absoluteFill}>
        <LockedScreen lock={lock} onCheckAgain={refreshLock} />
      </View>
    )}
    </View>
  );
}

export default function RootLayout() {
  // Headings and numbers use Barlow Condensed and interface text uses Inter, the same faces as the website. Both are bundled
  // with the app (no network fetch). If loading fails, `fontError` releases the opening so the app never waits on a font, and
  // text falls back to the phone's own font.
  const [fontsLoaded, fontError] = useFonts({ BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  // The opening plays once per launch over the app, which loads underneath it
  const [opening, setOpening] = useState(true);
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <View style={{ flex: 1 }}>
        <AuthGate />
        {opening ? <OpeningAnimation ready={fontsLoaded || !!fontError} onDone={() => setOpening(false)} /> : null}
      </View>
    </AuthProvider>
  );
}
