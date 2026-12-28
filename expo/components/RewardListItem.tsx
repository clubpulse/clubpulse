import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, display, fonts, radius, spacing } from '../constants/theme';

/** One reward row: an offer or a gift card tier. Disabled with a calm note when it cannot be redeemed yet. */
export function RewardListItem({ title, description, cost, balance, available, unavailableNote, icon, onPress }: {
  title: string;
  description?: string;
  cost: number;
  balance: number;
  available: boolean;
  unavailableNote: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  const short = cost - balance;
  const canTap = available && short <= 0;
  const status = !available ? unavailableNote : short > 0 ? `${short.toLocaleString('en-GB')} more Scores needed` : 'Redeem';

  return (
    <Pressable onPress={onPress} disabled={!canTap} accessibilityRole="button" accessibilityState={{ disabled: !canTap }} style={({ pressed }) => [styles.row, !canTap && styles.dim, pressed && { opacity: 0.7 }]}>
      <View style={styles.icon}><Ionicons name={icon} size={22} color={colors.brandPrimary} /></View>
      <View style={{ flex: 1 }}>
        <Text style={fonts.title} numberOfLines={1}>{title}</Text>
        {!!description && <Text style={fonts.small} numberOfLines={2}>{description}</Text>}
        <Text style={[fonts.small, canTap && { color: colors.brandPrimary }]}>{status}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={styles.cost}>{cost.toLocaleString('en-GB')}</Text>
        <Text style={fonts.small}>Scores</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg,
    backgroundColor: colors.surface1, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border,
  },
  dim: { opacity: 0.6 },
  icon: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  cost: { fontFamily: display.heavy, color: colors.brandPrimary, fontSize: 20, fontVariant: ['tabular-nums'] },
});
