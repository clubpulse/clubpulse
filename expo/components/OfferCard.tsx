import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, display } from '../constants/theme';
import { extractOfferHeadline } from '../../src/lib/rewards/offerHeadline';
import { isRedeemedOneTimeOffer, usageForOffer } from '../../src/lib/rewards/offerUsage';
import type { MemberOfferView } from '../lib/rewardsV1';

function offerIcon(offer: MemberOfferView): { set: 'ion' | 'mci'; name: string } {
  const text = `${offer.title} ${offer.advertiserName}`.toLowerCase();
  if (/pad|glove|helmet|protect/.test(text)) return { set: 'ion', name: 'shield-outline' };
  if (/bat|kit/.test(text)) return { set: 'mci', name: 'cricket' };
  if (/shoe|footwear|boot/.test(text)) return { set: 'ion', name: 'walk-outline' };
  if (/wear|shirt|clothing|apparel/.test(text)) return { set: 'ion', name: 'shirt-outline' };
  if (/nutrition|supplement|food/.test(text)) return { set: 'ion', name: 'nutrition-outline' };
  return { set: 'ion', name: 'pricetag-outline' };
}

export function OfferCard({ offer, onOpen }: {
  offer: MemberOfferView;
  onOpen: () => void;
}) {
  const { headline, subtitle } = extractOfferHeadline(offer);
  const usage = usageForOffer(offer);
  const redeemed = isRedeemedOneTimeOffer(offer);
  const status = redeemed ? 'Redeemed' : offer.unlocked ? 'Unlocked' : `${offer.scoreCost.toLocaleString('en-GB')} Scores`;
  const mark = offerIcon(offer);

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${offer.advertiserName}. ${headline}. ${status}. ${usage.usageLabel}`}
      style={[styles.tile, offer.unlocked && !redeemed && styles.tileOn, redeemed && styles.tileRedeemed]}
    >
      <View style={styles.row}>
        <View style={styles.mark} accessibilityElementsHidden>
          {mark.set === 'mci'
            ? <MaterialCommunityIcons name={mark.name as 'cricket'} size={20} color="#10251E" />
            : <Ionicons name={mark.name as keyof typeof Ionicons.glyphMap} size={20} color="#10251E" />}
        </View>
        <View style={styles.copy}>
          <Text style={styles.brand}>{offer.advertiserName}</Text>
          {!!subtitle && <Text style={styles.sub} numberOfLines={2}>{subtitle}</Text>}
          <Text style={styles.usage}>{usage.usageLabel}</Text>
        </View>
        <View style={styles.value}>
          <Text style={[styles.headline, redeemed && styles.headlineRedeemed]}>{headline}</Text>
          <View style={styles.pill}>
            {(offer.unlocked || redeemed) && <Ionicons name="checkmark" size={12} color={redeemed ? '#3d4440' : '#10251E'} />}
            <Text style={[styles.pillText, offer.unlocked && !redeemed && { color: '#10251E' }, redeemed && { color: '#3d4440' }]}>{status}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    minHeight: 88, width: '100%', paddingVertical: 14, paddingHorizontal: 4,
    backgroundColor: 'transparent', borderBottomWidth: 1, borderColor: colors.border,
  },
  tileOn: { borderColor: 'rgba(16,37,30,0.35)' },
  tileRedeemed: { backgroundColor: 'transparent' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { width: 44, height: 44, borderWidth: 1, borderColor: 'rgba(16,18,17,0.16)', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  value: { alignItems: 'flex-end', gap: 6, maxWidth: '42%' },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    minHeight: 28, paddingHorizontal: 8, borderRadius: 4, backgroundColor: '#F5F4EF',
    borderWidth: 1, borderColor: 'rgba(16,18,17,0.22)',
  },
  pillText: { fontSize: 12, fontWeight: '700', color: '#101211', fontVariant: ['tabular-nums'] },
  headline: { fontFamily: display.heavy, fontSize: 22, lineHeight: 24, letterSpacing: -0.4, color: '#101211', textAlign: 'right' },
  headlineRedeemed: { color: '#3d4440' },
  brand: { fontFamily: display.heavy, fontSize: 16, lineHeight: 18, color: colors.text },
  sub: { fontSize: 12, lineHeight: 16, color: '#3d4440' },
  usage: { fontSize: 12, lineHeight: 16, color: '#3d4440' },
});
