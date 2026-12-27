import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, display } from '../constants/theme';
import { extractOfferHeadline } from '../../src/lib/rewards/offerHeadline';
import type { MemberOfferView } from '../lib/rewardsV1';

export function OfferCard({ offer, onOpen }: {
  offer: MemberOfferView;
  onOpen: () => void;
}) {
  const { headline, subtitle } = extractOfferHeadline(offer);
  const status = offer.unlocked ? 'Unlocked' : `${offer.scoreCost.toLocaleString('en-GB')} Scores`;

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${offer.advertiserName}. ${headline}. ${status}`}
      style={[styles.tile, offer.unlocked && styles.tileOn]}
    >
      <View style={styles.pill}>
        {offer.unlocked && <Ionicons name="checkmark" size={12} color={colors.brandPrimary} />}
        <Text style={[styles.pillText, offer.unlocked && { color: colors.brandPrimary }]}>{status}</Text>
      </View>
      <Text style={styles.headline}>{headline}</Text>
      <Text style={styles.brand}>{offer.advertiserName}</Text>
      {!!subtitle && <Text style={styles.sub} numberOfLines={2}>{subtitle}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    minHeight: 168, width: '100%', gap: 8, padding: 14, borderRadius: 16,
    backgroundColor: colors.surface1, borderWidth: 1, borderColor: colors.border,
  },
  tileOn: { borderColor: 'rgba(198,255,26,0.55)' },
  pill: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4,
    minHeight: 22, paddingHorizontal: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.06)',
  },
  pillText: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.78)' },
  headline: { fontFamily: display.heavy, fontSize: 26, lineHeight: 28, letterSpacing: -0.6, color: colors.brandPrimary },
  brand: { fontFamily: display.heavy, fontSize: 14, lineHeight: 18, color: colors.white },
  sub: { fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.62)' },
});
