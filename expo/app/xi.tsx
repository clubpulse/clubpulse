// Shows The XI inside the phone app. The Community fantasy page hands over a signed https URL on The XI's own site.
// Uses the WebView already in this build, so a free OTA does not need a new native module.

import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import * as WebBrowser from 'expo-web-browser';
import { ActivityIndicator } from '../components/LogoLoader';
import { parseXiOpen, XI_OPEN_TYPE } from '../lib/xiLaunch';
import { xiFantasyEnabled } from '../constants/features';
import { colors, fonts, radius, spacing } from '../constants/theme';

const ALLOWED_HOSTS = ['the-xi.app', 'www.the-xi.app'];

function allowedXiUrl(raw: string | string[] | undefined): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return null;
  return parseXiOpen(JSON.stringify({ type: XI_OPEN_TYPE, url: value }));
}

export default function XiScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ url?: string }>();
  const startUrl = useMemo(() => allowedXiUrl(params.url), [params.url]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(startUrl ? null : 'The XI could not be opened.');
  const showFantasy = xiFantasyEnabled();

  useEffect(() => {
    if (!showFantasy) router.replace('/(tabs)/community' as never);
  }, [router, showFantasy]);

  if (!showFantasy) return null;

  const allow = (request: WebViewNavigation) => {
    if (request.url.startsWith('about:') || request.url.startsWith('blob:')) return true;
    try {
      const u = new URL(request.url);
      if (u.protocol === 'https:' && ALLOWED_HOSTS.includes(u.hostname.toLowerCase())) return true;
    } catch {
      return false;
    }
    WebBrowser.openBrowserAsync(request.url).catch(() => undefined);
    return false;
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      {startUrl && !error && (
        <WebView
          source={{ uri: startUrl }}
          style={styles.web}
          onLoadEnd={() => setLoading(false)}
          onError={() => setError('Could not load The XI. Check your connection.')}
          onShouldStartLoadWithRequest={allow}
          sharedCookiesEnabled
          domStorageEnabled
          javaScriptEnabled
          allowsBackForwardNavigationGestures
          setSupportMultipleWindows={false}
        />
      )}

      {loading && !error && startUrl && (
        <View style={styles.cover} pointerEvents="none">
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
      )}

      {error && (
        <View style={styles.cover}>
          <Text style={[fonts.regular, styles.errorText]}>{error}</Text>
          <Pressable onPress={() => router.back()} style={({ pressed }) => [styles.retry, pressed && { opacity: 0.8 }]}>
            <Text style={styles.retryText}>Back</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  web: { flex: 1, backgroundColor: '#0A1024' },
  cover: {
    position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  errorText: { textAlign: 'center', marginBottom: spacing.lg, color: '#fff' },
  retry: { backgroundColor: colors.gold, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.md },
  retryText: { color: colors.navy, fontWeight: '700', fontSize: 16 },
});
