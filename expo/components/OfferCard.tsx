import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, display } from '../constants/theme';
import { extractOfferHeadline } from '../../src/lib/rewards/offerHeadline';
import { isRedeemedOneTimeOffer, usageForOffer } from '../../src/lib/rewards/offerUsage';
import type { MemberOfferView } from '../lib/rewardsV1';

export function OfferCard({ offer, onOpen }: {
  offer: MemberOfferView;
  onOpen: () => void;
}) {
  const { headline, subtitle } = extractOfferHeadline(offer);
  const usage = usageForOffer(offer);
  const redeemed = isRedeemedOneTimeOffer(offer);
  const status = redeemed ? 'Redeemed' : offer.unlocked ? 'Unlocked' : `${offer.scoreCost.toLocaleString('en-GB')} Scores`;

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${offer.advertiserName}. ${headline}. ${status}. ${usage.usageLabel}`}
      style={[styles.tile, offer.unlocked && !redeemed && styles.tileOn, redeemed && styles.tileRedeemed]}
    >
      <View style={styles.pill}>
        {(offer.unlocked || redeemed) && <Ionicons name="checkmark" size={12} color={redeemed ? '#3d4440' : '#10251E'} />}
        <Text style={[styles.pillText, offer.unlocked && !redeemed && { color: '#10251E' }, redeemed && { color: '#3d4440' }]}>{status}</Text>
      </View>
      <Text style={[styles.headline, redeemed && styles.headlineRedeemed]}>{headline}</Text>
      <Text style={styles.brand}>{offer.advertiserName}</Text>
      {!!subtitle && <Text style={styles.sub} numberOfLines={2}>{subtitle}</Text>}
      <Text style={styles.usage}>{usage.usageLabel}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    minHeight: 168, width: '100%', gap: 8, padding: 14, borderRadius: 8,
    backgroundColor: colors.surface1, borderWidth: 1, borderColor: colors.border,
  },
  tileOn: { borderColor: 'rgba(198,255,26,0.55)' },
  tileRedeemed: { borderColor: 'rgba(16,18,17,0.18)', backgroundColor: '#F5F4EF' },
  pill: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4,
    minHeight: 22, paddingHorizontal: 8, borderRadius: 4, backgroundColor: '#FFFFFF',
  },
  pillText: { fontSize: 11, fontWeight: '700', color: '#3d4440', fontVariant: ['tabular-nums'] },
  headline: { fontFamily: display.heavy, fontSize: 26, lineHeight: 28, letterSpacing: -0.6, color: '#101211' },
  headlineRedeemed: { color: '#3d4440' },
  brand: { fontFamily: display.heavy, fontSize: 14, lineHeight: 18, color: colors.text },
  sub: { fontSize: 12, lineHeight: 16, color: '#3d4440' },
  usage: { marginTop: 'auto', fontSize: 11, lineHeight: 15, color: '#3d4440' },
});
