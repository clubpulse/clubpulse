// One ball, replayed from its own clip with the ball, bat and body overlays. This is the signed-in website's replay page in a full-screen
// sheet, so the phone and the website show the same thing and the overlays are read once, on this phone, and kept for next time.
// The clip link is made on the server for the player or a linked coach only.

import { useCallback, useEffect, useState } from 'react';
import { Linking, Modal, Platform, Pressable, SafeAreaView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import { ActivityIndicator } from '../LogoLoader';
import { supabase } from '../../lib/supabase';
import { colors, radius, spacing } from '../../constants/theme';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

export function ReplayButton({ ballId, onOpen }: { ballId: string; onOpen: (id: string) => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Replay this ball from your clip" onPress={() => onOpen(ballId)}
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderRadius: radius.pill, backgroundColor: colors.gold }}>
      <Feather name="play" size={16} color={colors.navy} />
      <Text style={{ color: colors.navy, fontWeight: '700' }}>Replay with overlays</Text>
    </Pressable>
  );
}

export function ReplaySheet({ ballId, onClose }: { ballId: string | null; onClose: () => void }) {
  const [source, setSource] = useState<{ uri: string; method: 'POST'; body: string; headers: Record<string, string> } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async () => {
    if (!ballId) return;
    setError(null);
    if (!BASE_URL) { setError('This build is missing its server address.'); return; }
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token ?? '';
    setSource({
      uri: `${BASE_URL}/auth/app-session`,
      method: 'POST',
      body: `token=${encodeURIComponent(token)}&next=${encodeURIComponent(`/net-lab-replay/${ballId}?embed=1`)}`,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  }, [ballId]);

  useEffect(() => { setSource(null); if (ballId) void start(); }, [ballId, start]);

  const allow = useCallback((request: WebViewNavigation) => {
    if (!BASE_URL || request.url.startsWith('about:') || request.url.startsWith('blob:')) return true;
    if (request.url.startsWith(BASE_URL)) return true;
    Linking.openURL(request.url).catch(() => null);
    return false;
  }, []);

  return (
    <Modal visible={!!ballId} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.navy }}>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', padding: spacing.sm }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close the replay" onPress={onClose} style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Feather name="x" size={22} color={colors.white} />
          </Pressable>
        </View>
        {error ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md }}>
            <Text style={{ color: colors.white, textAlign: 'center' }}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={start} style={{ backgroundColor: colors.gold, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.md }}>
              <Text style={{ color: colors.navy, fontWeight: '700' }}>Try again</Text>
            </Pressable>
          </View>
        ) : !source ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color={colors.gold} /></View>
        ) : (
          <WebView
            source={source}
            style={{ flex: 1, backgroundColor: colors.navy }}
            onShouldStartLoadWithRequest={allow}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            sharedCookiesEnabled
            domStorageEnabled
            javaScriptEnabled
            setSupportMultipleWindows={false}
            {...(Platform.OS === 'ios' ? { allowsBackForwardNavigationGestures: false } : {})}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}
