import { StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from './LogoLoader';
import { Card } from './Card';
import { colors, fonts, radius, spacing, tabularNums } from '../constants/theme';
import type { Wallet } from '../lib/api';

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
const scoresToGbp = (scores: number) => gbp.format(scores / 100);   // 100 Scores = £1 (500 Scores = £5)

export function WalletCard({ wallet, loading }: { wallet: Wallet | null; loading: boolean }) {
  const flexi = wallet?.flexi_balance ?? 0;
  const reward = wallet?.reward_balance ?? 0;
  const total = flexi + reward;

  return (
    <Card>
      <Text style={styles.label}>YOUR SCORES</Text>
      {loading ? (
        <ActivityIndicator size="large" color={colors.forest} style={{ alignSelf: 'flex-start' }} />
      ) : (
        <>
          <Text style={[fonts.big, tabularNums]}>{total.toLocaleString('en-GB')}</Text>
          <Text style={fonts.small}>≈ {scoresToGbp(total)} · 100 Scores = £1</Text>
          <View style={styles.row}>
            <View style={styles.tile}>
              <Text style={styles.tileLabel}>Flexi</Text>
              <Text style={[fonts.title, tabularNums, { color: '#F5F4EF' }]}>{flexi.toLocaleString('en-GB')}</Text>
            </View>
            <View style={styles.tile}>
              <Text style={styles.tileLabel}>Reward</Text>
              <Text style={[fonts.title, tabularNums, { color: '#F5F4EF' }]}>{reward.toLocaleString('en-GB')}</Text>
            </View>
          </View>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  label: { ...fonts.small, letterSpacing: 1, marginBottom: spacing.sm, color: colors.forest },
  row: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  tile: { flex: 1, backgroundColor: colors.forest, borderRadius: radius.md, padding: spacing.md },
  tileLabel: { ...fonts.small, marginBottom: spacing.xs, color: 'rgba(245,244,239,0.78)' },
});
