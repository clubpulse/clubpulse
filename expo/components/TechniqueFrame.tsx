// Technique stays the website's Analyse page, signed in, with the camera.
// part=pose hides Net Lab there so this phone screen is the only Net Lab.

import { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { ActivityIndicator } from './LogoLoader';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import { supabase } from '../lib/supabase';
import { colors, fonts, radius, spacing } from '../constants/theme';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

export function TechniqueFrame() {
  const [source, setSource] = useState<{ uri: string; method: 'POST'; body: string; headers: Record<string, string> } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async () => {
    setError(null);
    if (!BASE_URL) {
      setError('This build is missing its server address.');
      return;
    }
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token ?? '';
    setSource({
      uri: `${BASE_URL}/auth/app-session`,
      method: 'POST',
      body: `token=${encodeURIComponent(token)}&next=${encodeURIComponent('/analyse?part=pose')}`,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  }, []);

  useEffect(() => { start(); }, [start]);

  const allow = useCallback((request: WebViewNavigation) => {
    if (!BASE_URL || request.url.startsWith('about:') || request.url.startsWith('blob:')) return true;
    if (request.url.startsWith(BASE_URL)) return true;
    Linking.openURL(request.url).catch(() => null);
    return false;
  }, []);

  if (error) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md }}>
        <Text style={[fonts.regular, { textAlign: 'center' }]}>{error}</Text>
        <Pressable onPress={start} accessibilityRole="button" style={{ backgroundColor: colors.gold, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.md }}>
          <Text style={{ color: colors.navy, fontWeight: '700' }}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  if (!source) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color={colors.gold} /></View>;

  return (
    <WebView
      source={source}
      style={{ flex: 1, backgroundColor: colors.background }}
      onShouldStartLoadWithRequest={allow}
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      mediaCapturePermissionGrantType={Platform.OS === 'ios' ? 'grant' : undefined}
      sharedCookiesEnabled
      domStorageEnabled
      javaScriptEnabled
      setSupportMultipleWindows={false}
    />
  );
}
