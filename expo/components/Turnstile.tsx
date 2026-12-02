import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import WebView, { type WebViewMessageEvent } from 'react-native-webview';
import { turnstileBaseUrl, turnstileHtml, turnstileSiteKey } from '../lib/captcha';

export type TurnstileHandle = { reset: () => void };

type Props = { onToken: (token: string | null) => void };

/**
 * Cloudflare Turnstile inside the auth screens. Renders nothing when EXPO_PUBLIC_TURNSTILE_SITE_KEY
 * is unset, so local builds keep working. A token is single-use: call reset() after each attempt.
 */
export const Turnstile = forwardRef<TurnstileHandle, Props>(function Turnstile({ onToken }, ref) {
  const web = useRef<WebView>(null);
  const siteKey = turnstileSiteKey();
  const html = useMemo(() => turnstileHtml(siteKey), [siteKey]);

  useImperativeHandle(ref, () => ({
    reset() {
      onToken(null);
      web.current?.injectJavaScript('if (window.turnstile) window.turnstile.reset(); true;');
    },
  }), [onToken]);

  if (!html) return null;

  function onMessage(event: WebViewMessageEvent) {
    let token: string | null = null;
    try {
      const msg = JSON.parse(event.nativeEvent.data) as { type?: string; token?: string };
      if (msg.type === 'token' && typeof msg.token === 'string' && msg.token.length > 0) token = msg.token;
    } catch {
      token = null;
    }
    onToken(token);
  }

  return (
    <View style={styles.frame} accessibilityLabel="Security check">
      <WebView
        ref={web}
        originWhitelist={['*']}
        source={{ html, baseUrl: turnstileBaseUrl() }}
        onMessage={onMessage}
        scrollEnabled={false}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        style={styles.web}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  frame: { height: 80, backgroundColor: 'transparent' },
  web: { flex: 1, backgroundColor: 'transparent' },
});
