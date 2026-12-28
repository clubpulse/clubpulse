import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, Stack, router } from 'expo-router';
import { Card } from '../components/Card';
import {
  AWIN_CATEGORY_CONFIG,
  type AwinCategory,
  IAP_PRODUCTS_049,
  IAP_PRODUCTS_099,
  type IAPProduct,
} from '../lib/iap';
import { DEALS_ENABLED, PAID_SCRATCH_CARDS_ENABLED, STORE_ENABLED } from '../constants/features';
import { colors, fonts, radius, spacing } from '../constants/theme';

import { Glyph } from '../components/Glyph';
export default function StoreScreen() {
  // Reachable by deep link even with the Store switched off
  if (!STORE_ENABLED) return <Redirect href="/" />;
  return <StoreScreenContent />;
}

function StoreScreenContent() {
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Store',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.white,
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Paid scratch cards stay hidden until the flag is on. */}
        {PAID_SCRATCH_CARDS_ENABLED && <>
        <View style={{ gap: spacing.sm }}>
          <Text style={fonts.heading}>Scratch & Win</Text>
          <Text style={fonts.small}>
            Every card wins, and you choose the prize: pick the brand discount or gift card discount you want.
            Some cards add a bonus streak shield or exclusive badge.
          </Text>
        </View>

        {/* Scratch card CTAs */}
        <View style={styles.scratchRow}>
          <ScratchCardCTA
            title="Net Session"
            subtitle="3 panels"
            price="£0.49"
            emoji="cricket-bat-and-ball"
            topPrize="Up to 15% off gift cards"
            highlight={false}
            onPress={() => router.push('/scratch-card/net_session')}
          />
          <ScratchCardCTA
            title="Match Day"
            subtitle="6 balls · wicket ends innings"
            price="£0.99"
            emoji="stadium"
            topPrize="Up to 20% off gift cards"
            highlight
            onPress={() => router.push('/scratch-card/match_day')}
          />
        </View>

        {/* Odds must be reachable before purchase (App Store guideline 3.1.1) */}
        <Pressable onPress={() => router.push('/odds')} hitSlop={8}>
          <Text style={styles.oddsLink}>See the odds of every prize</Text>
        </Pressable>
        </>}

        {/* Awin discount categories preview */}
        <View style={{ gap: spacing.md }}>
          <Text style={fonts.title}>Win discounts from these categories</Text>
          <View style={styles.categoryGrid}>
            {(Object.entries(AWIN_CATEGORY_CONFIG) as [AwinCategory, typeof AWIN_CATEGORY_CONFIG[AwinCategory]][]).map(
              ([key, cfg]) => (
                <View key={key} style={styles.categoryChip}>
                  <Glyph e={cfg.icon} size={20} />
                  <Text style={[styles.categoryChipText, { color: cfg.color }]}>{cfg.label}</Text>
                </View>
              ),
            )}
          </View>
          <Text style={[fonts.small, { textAlign: 'center' }]}>
            Partner brands are announced here as they join.
          </Text>
        </View>

        {/* Browse all deals CTA */}
        {DEALS_ENABLED && (
          <Pressable
            onPress={() => router.push('/deals')}
            style={({ pressed }) => [styles.browseDealsCta, pressed && { opacity: 0.8 }]}
          >
            <Text style={styles.browseDealsText}>Browse All Deals & Discounts →</Text>
          </Pressable>
        )}

        {/* Divider */}
        <View style={styles.divider} />

        {/* Other IAPs — £0.49 tier */}
        <View style={{ gap: spacing.md }}>
          <Text style={fonts.title}>£0.49</Text>
          {IAP_PRODUCTS_049.filter((p) => !p.id.includes('card')).map((product) => (
            <ProductRow key={product.id} product={product} />
          ))}
        </View>

        {/* Other IAPs — £0.99 tier */}
        <View style={{ gap: spacing.md }}>
          <Text style={fonts.title}>£0.99</Text>
          {IAP_PRODUCTS_099.filter((p) => !p.id.includes('card')).map((product) => (
            <ProductRow key={product.id} product={product} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ── Scratch Card CTA ── */

function ScratchCardCTA({
  title,
  subtitle,
  price,
  emoji,
  topPrize,
  highlight,
  onPress,
}: {
  title: string;
  subtitle: string;
  price: string;
  emoji: string;
  topPrize: string;
  highlight: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.scratchCard,
        highlight && styles.scratchCardHighlight,
        pressed && { opacity: 0.8 },
      ]}
    >
      {highlight && <View style={styles.popularBadge}><Text style={styles.popularText}>POPULAR</Text></View>}
      <Glyph e={emoji} size={36} />
      <Text style={[fonts.title, { textAlign: 'center', fontSize: 16 }]}>{title}</Text>
      <Text style={[fonts.small, { textAlign: 'center', fontSize: 12 }]}>{subtitle}</Text>
      <View style={styles.topPrizeBadge}>
        <Text style={styles.topPrizeText}>{topPrize}</Text>
      </View>
      <View style={styles.priceBtn}>
        <Text style={styles.priceBtnText}>{price}</Text>
      </View>
    </Pressable>
  );
}

/* ── Product Row ── */

function ProductRow({ product }: { product: IAPProduct }) {
  return (
    <Card style={styles.productRow}>
      <View style={styles.productInfo}>
        <Glyph e={product.icon} size={24} />
        <View style={{ flex: 1 }}>
          <Text style={fonts.regular}>{product.name}</Text>
          <Text style={[fonts.small, { fontSize: 12 }]}>{product.description}</Text>
        </View>
        <Pressable style={({ pressed }) => [styles.buyBtn, pressed && { opacity: 0.7 }]}>
          <Text style={styles.buyBtnText}>£{product.priceGBP.toFixed(2)}</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.xl },

  scratchRow: { flexDirection: 'row', gap: spacing.md },
  scratchCard: {
    flex: 1,
    backgroundColor: colors.surface1,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border as string,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
  },
  scratchCardHighlight: {
    borderColor: 'rgba(198,255,26,0.4)',
    backgroundColor: 'rgba(198,255,26,0.04)',
  },
  popularBadge: {
    position: 'absolute',
    top: -8,
    backgroundColor: colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  popularText: { color: colors.background, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  topPrizeBadge: {
    backgroundColor: 'rgba(198,255,26,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  topPrizeText: { color: colors.gold, fontSize: 12, fontWeight: '600' },
  priceBtn: {
    backgroundColor: colors.brandPrimary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    marginTop: spacing.xs,
  },
  priceBtnText: { color: colors.ink, fontWeight: '700', fontSize: 14 },

  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface1,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border as string,
  },
  categoryChipText: { fontSize: 12, fontWeight: '600' },

  oddsLink: {
    color: colors.brandSky,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    textDecorationLine: 'underline',
    marginTop: -spacing.md,
  },

  browseDealsCta: {
    backgroundColor: 'rgba(198,255,26,0.1)',
    borderWidth: 1,
    borderColor: colors.brandPrimary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center' as const,
  },
  browseDealsText: { color: colors.brandSky, fontWeight: '700', fontSize: 14 },

  divider: { height: 1, backgroundColor: colors.border as string },

  productRow: { padding: spacing.sm },
  productInfo: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  buyBtn: {
    backgroundColor: colors.surface2,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border as string,
  },
  buyBtnText: { color: colors.brandSky, fontWeight: '700', fontSize: 14 },
});
