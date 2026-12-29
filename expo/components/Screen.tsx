// The frame the launch list screens share: a safe area, a scroll view with pull-to-refresh, and a title.

import { useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, display, fonts, spacing } from '../constants/theme';

export function Screen({ title, intro, onRefresh, children }: { title: string; intro?: string; onRefresh?: () => Promise<void>; children: ReactNode }) {
  const [refreshing, setRefreshing] = useState(false);
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} tintColor={colors.white} onRefresh={async () => { setRefreshing(true); await onRefresh(); setRefreshing(false); }} /> : undefined}>
        <View style={styles.rule} />
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        {!!intro && <Text style={[fonts.small, { lineHeight: 19 }]}>{intro}</Text>}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  rule: { width: 48, height: 4, backgroundColor: colors.brandPrimary },
  title: { fontFamily: display.heavy, fontSize: 36, lineHeight: 38, color: colors.white, letterSpacing: -0.4, textTransform: 'uppercase' },
});
