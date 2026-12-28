// One calm presentation for the three states every native list shares: loading, empty and failed.
// Presentation only. The caller decides which state applies and what Retry does.

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from './LogoLoader';
import { colors, display, fonts, spacing, ui, v7 } from '../constants/theme';

type Props = {
  kind: 'loading' | 'empty' | 'error';
  title?: string;
  body?: string;
  onRetry?: () => void;
  retryLabel?: string;
};

export function StateNotice({ kind, title, body, onRetry, retryLabel = 'Try again' }: Props) {
  return (
    <View style={styles.wrap} accessibilityLiveRegion="polite" accessibilityRole={kind === 'error' ? 'alert' : undefined}>
      {kind === 'loading' ? <ActivityIndicator size="small" color={colors.white} /> : null}
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {body ? <Text style={[fonts.small, styles.body]}>{body}</Text> : null}
      {kind === 'error' && onRetry ? (
        <Pressable onPress={onRetry} accessibilityRole="button" style={({ pressed }) => [styles.retry, pressed && { opacity: 0.8 }]}>
          <Text style={styles.retryText}>{retryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center', gap: spacing.sm, padding: spacing.xl, borderWidth: 1, borderColor: v7.rule, borderRadius: 8,
  },
  title: { fontFamily: display.bold, fontSize: 18, color: colors.white, textAlign: 'center' },
  body: { textAlign: 'center', lineHeight: 19 },
  retry: { minHeight: 44, paddingHorizontal: spacing.xl, justifyContent: 'center', borderRadius: 8, backgroundColor: colors.white, marginTop: spacing.sm },
  retryText: { color: '#0A1024', fontFamily: ui.bold, fontSize: 15 },
});
