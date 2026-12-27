// Shows a page of the SHIFTUP website inside the app, signed in as the same person.
// Used for the features that only exist on the web so far: video analysis (which needs the
// camera), highlights, progress tracking and coaching.
//
// Every visit starts at /auth/app-session, which signs the web view in and then moves on to the
// page asked for. Only the short-lived access token is sent, and only to our own server.

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, PermissionsAndroid, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import { supabase } from '../lib/supabase';
import { buildAppSessionSource, createRetryGuard, isSignInUrl } from '../lib/appSession';
import { HIDE_XI_FANTASY_JS, parseXiOpen } from '../lib/xiLaunch';
import { xiFantasyEnabled } from '../constants/features';
import { parsePageMessage, stepsStateScript, type StepsBridge } from '../lib/stepsBridge';
import { colors, fonts, radius, spacing } from '../constants/theme';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

const fantasyPath = (raw: string) => {
  const page = raw.split(/[?#]/)[0] || '/';
  return page === '/community/fantasy' || page.startsWith('/community/fantasy/');
};

// shiftup.club and www.shiftup.club are the same site; the server may send us from one to the other
const bare = (url: string) => url.replace(/^(https?:\/\/)www\./, '$1');

// Website pages this screen may show. Keep in step with APP_PATHS in src/lib/auth/app-view.ts.
const IN_APP_PATHS = [
  '/auth', '/onboarding', '/sessions', '/analyse', '/highlights', '/coaching-history', '/development', '/player-report', '/log-performance',
  '/coaching', '/qualifications', '/privacy', '/terms', '/safeguarding', '/api',
  '/mentor-match', '/opposition-intel', '/cricket-cv', '/form-guide',
  '/coach', '/small-group', '/parent', '/community', '/academy', '/wellness', '/availability', '/match-day', '/join',
  '/marketplace', '/kit-discounts',
];

type Source = { uri: string; method: 'POST'; body: string; headers: Record<string, string> };

type Props = {
  path?: string;
  title?: string;
  camera?: boolean;
  /** The phone's steps, handed to the Wellness Overview page, which draws them (see lib/stepsBridge.ts). */
  steps?: StepsBridge;
};

export default function WebScreen({ path: pathProp, title: titleProp, camera: cameraProp, steps }: Props = {}) {
  const params = useLocalSearchParams<{ path?: string; title?: string; camera?: string }>();
  const requested = pathProp ?? (typeof params.path === 'string' ? params.path : undefined);
  const path = requested && !xiFantasyEnabled() && fantasyPath(requested) ? '/community' : requested;
  const title = titleProp ?? (typeof params.title === 'string' ? params.title : undefined);
  const camera = cameraProp ? '1' : params.camera;
  const navigation = useNavigation();
  const router = useRouter();
  const web = useRef<WebView>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Bumped to load the handoff again from scratch
  const [round, setRound] = useState(0);
  const lastUrl = useRef('');
  // One repeat of the handoff per mount, so a page that really needs sign-in can never loop
  const retry = useRef(createRetryGuard());

  useEffect(() => {
    if (title) navigation.setOptions({ title });
  }, [navigation, title]);

  // Whenever the steps change, the page is told. It asks once when it opens too.
  const stepsState = steps?.state;
  useEffect(() => {
    if (stepsState) web.current?.injectJavaScript(stepsStateScript(stepsState));
  }, [stepsState]);


  const start = useCallback(async () => {
    setError(null);
    setLoading(true);
    setSource(null);
    if (!BASE_URL) {
      setError('This build is missing its server address.');
      return;
    }
    // Android only passes the camera to a web page if the app itself already holds it. Asking never holds
    // the page back: if the request is slow or never answers, the page still opens.
    if (camera === '1' && Platform.OS === 'android') {
      try {
        void Promise.resolve(PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA)).catch(() => null);
      } catch {
        // No camera permission is not a reason to leave the screen blank
      }
    }
    // The phone's token is renewed first when it is old or about to run out
    const { source: next } = await buildAppSessionSource(supabase.auth, BASE_URL, path ?? '/analyse');
    setSource(next);
  }, [camera, path]);

  // The web view landed on Sign in while the phone is still signed in: get a new token and hand over again
  const resync = useCallback(async () => {
    if (!BASE_URL || !retry.current.take()) return;
    const { source: next, signedIn } = await buildAppSessionSource(supabase.auth, BASE_URL, path ?? '/analyse', { force: true });
    if (!signedIn) return; // Really signed out on the phone, so the website's Sign in page is right
    setLoading(true);
    setSource(next);
    setRound((n) => n + 1);
  }, [path]);

  // Back from the background (after a long idle the web session may be gone)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      retry.current.reset();
      if (BASE_URL && isSignInUrl(lastUrl.current, BASE_URL)) void resync();
    });
    return () => sub.remove();
  }, [resync]);

  useEffect(() => {
    start();
  }, [start]);

  // Links inside a page can lead to another page (Development tracking to Analyse, say), so the
  // header follows whatever page is showing. Web titles look like "Analyse | SHIFTUP".
  const followTitle = useCallback((state: WebViewNavigation) => {
    lastUrl.current = state.url ?? '';
    if (BASE_URL && !state.loading && isSignInUrl(state.url, BASE_URL)) void resync();
    const pageTitle = state.title?.split('|')[0].trim();
    if (pageTitle && !state.loading && !/^https?:|^about:/.test(pageTitle) && pageTitle !== 'SHIFTUP') {
      navigation.setOptions({ title: pageTitle });
    }
  }, [navigation, resync]);

  // Only the coaching and video pages are shown inside the app. The rest of the website (which
  // has its own menus, and pages the app already has natively) stays out of this screen.
  // Other sites open in the phone's browser.
  const allow = useCallback((request: WebViewNavigation) => {
    if (!BASE_URL || request.url.startsWith('about:') || request.url.startsWith('blob:')) return true;
    const base = bare(BASE_URL);
    const url = bare(request.url);
    if (!url.startsWith(base)) {
      Linking.openURL(request.url).catch(() => null);
      return false;
    }
    const pagePath = url.slice(base.length).split(/[?#]/)[0] || '/';
    if (!xiFantasyEnabled() && fantasyPath(pagePath)) {
      web.current?.injectJavaScript("location.replace('/community'); true;");
      return false;
    }
    if (IN_APP_PATHS.some((allowed) => pagePath === allowed || pagePath.startsWith(`${allowed}/`))) return true;
    // Coach AI has its own screen in the app
    if (pagePath === '/profile') { router.replace('/(tabs)/profile' as never); return false; }
    // The Home tab is this page; a link to it from any other page goes back to the tab
    if (pagePath === '/dashboard') {
      if (/[?&]app=home(&|$)/.test(url)) return true;
      router.replace('/(tabs)');
      return false;
    }
    if (pagePath === '/companion') router.replace('/(tabs)/companion');
    return false;
  }, [router]);

  return (
    <SafeAreaView style={styles.safe} edges={pathProp ? [] : ['bottom']}>
      {source && !error && (
        <WebView
          key={round}
          ref={web}
          source={source}
          style={styles.web}
          containerStyle={styles.web}
          onLoadEnd={() => setLoading(false)}
          onError={() => setError('Could not load this page. Check your connection.')}
          onHttpError={(event) => {
            if (event.nativeEvent.statusCode >= 500) setError('SHIFTUP is having trouble. Please try again in a moment.');
          }}
          onShouldStartLoadWithRequest={allow}
          onNavigationStateChange={followTitle}
          injectedJavaScript={xiFantasyEnabled() ? undefined : HIDE_XI_FANTASY_JS}
          onMessage={(event) => {
            // Community fantasy: open The XI's own site in the in-app WebView
            const xiUrl = parseXiOpen(event.nativeEvent.data);
            if (xiUrl) {
              if (xiFantasyEnabled()) router.push({ pathname: '/xi', params: { url: xiUrl } } as never);
              return;
            }
            if (!steps) return;
            const message = parsePageMessage(event.nativeEvent.data);
            if (message === 'steps:ready') web.current?.injectJavaScript(stepsStateScript(steps.state));
            else if (message === 'steps:sync') steps.onSync();
          }}
          // The camera preview has to play inside the page, without a tap and not full screen
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          // Once iOS has asked for the camera, do not ask a second time on behalf of the page
          mediaCapturePermissionGrantType="grant"
          sharedCookiesEnabled
          domStorageEnabled
          javaScriptEnabled
          allowsBackForwardNavigationGestures
          pullToRefreshEnabled
          setSupportMultipleWindows={false}
          decelerationRate="normal"
        />
      )}

      {loading && !error && (
        <View style={styles.cover} pointerEvents="none">
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
      )}

      {error && (
        <View style={styles.cover}>
          <Text style={[fonts.regular, styles.errorText]}>{error}</Text>
          <Pressable onPress={start} style={({ pressed }) => [styles.retry, pressed && { opacity: 0.8 }]}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  web: { flex: 1, backgroundColor: '#0B0B0B' },
  cover: {
    position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  errorText: { textAlign: 'center', marginBottom: spacing.lg },
  retry: { backgroundColor: colors.gold, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.md },
  retryText: { color: colors.navy, fontWeight: '700', fontSize: 16 },
});
