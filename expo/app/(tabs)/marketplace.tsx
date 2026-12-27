// Rewards: Offers, Cashback, Gift Cards, Redeemed. No cash out. The same four tabs, words and numbers as the website.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { ActivityIndicator } from '../../components/LogoLoader';
import { BackBar } from '../../components/BackBar';
import { OfferCard } from '../../components/OfferCard';
import { OfferUnlockSheet } from '../../components/OfferUnlockSheet';
import { RewardListItem } from '../../components/RewardListItem';
import { api, ApiError } from '../../lib/api';
import {
  CASHBACK_SOON_NOTE, CLUB_ADMIN_NOTE, GIFT_SOON_NOTE, OFFERS_ACTIVE_EMPTY_NOTE, OFFERS_EMPTY_NOTE, REDEEMED_EMPTY_NOTE, REWARDS_TABS, giftTitle, newIdempotencyKey,
  type Catalogue, type MemberOfferView, type OffersPayload, type RewardsTab,
} from '../../lib/rewardsV1';
import { splitMemberOffers } from '../../../src/lib/rewards/offerUsage';
import { colors, display, fonts, radius, spacing } from '../../constants/theme';

export default function RewardsScreen() {
  const [data, setData] = useState<Catalogue | null>(null);
  const [offers, setOffers] = useState<MemberOfferView[]>([]);
  const [emptyNote, setEmptyNote] = useState<string | null>(OFFERS_EMPTY_NOTE);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<RewardsTab>('offers');
  const [openId, setOpenId] = useState<number | null>(null);
  const busy = useRef(false);
  const openOffer = offers.find((o) => o.promotionId === openId) ?? null;
  const { active: activeOffers, redeemed: redeemedOffers } = splitMemberOffers(offers);
  const sheetOpen = !!openOffer && !!data && (tab === 'offers' || tab === 'redeemed');

  const load = useCallback(async () => {
    try {
      const [catalogue, live] = await Promise.all([
        api<Catalogue>('/api/rewards/catalogue'),
        api<OffersPayload>('/api/rewards/offers'),
      ]);
      setData(catalogue);
      setOffers(live.offers);
      setEmptyNote(live.emptyNote);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load rewards');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function spendGift(rewardId: string) {
    if (busy.current) return;
    busy.current = true;
    try {
      await api('/api/rewards/redeem-gift-card', {
        method: 'POST', body: { rewardId, idempotencyKey: newIdempotencyKey() },
      });
      await load();
      Alert.alert('Done', 'Your e-gift card is on its way to your email.');
    } catch (e) {
      Alert.alert('Could not redeem', e instanceof ApiError ? e.message : 'Something went wrong');
    } finally {
      busy.current = false;
    }
  }

  function confirmGift(rewardId: string | null, title: string, cost: number) {
    if (!rewardId || !data) return;
    Alert.alert('Redeem gift card', `Spend ${cost.toLocaleString('en-GB')} Scores on ${title}? You will have ${(data.balance - cost).toLocaleString('en-GB')} left.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: () => spendGift(rewardId) },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BackBar />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.brandPrimary} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
      >
        <View style={styles.head}>
          <View style={{ flex: 1 }}>
            <Text style={fonts.heading}>Rewards</Text>
            <Text style={fonts.small}>Spend your Scores on offers, cashback and gift cards.</Text>
          </View>
          {data && (
            <View style={styles.balance}>
              <Ionicons name="logo-bitcoin" size={16} color={colors.brandPrimary} />
              <Text style={styles.balanceText}>{data.balance.toLocaleString('en-GB')} Scores</Text>
            </View>
          )}
        </View>

        {data && !data.canEarn && <Text style={styles.note}>{CLUB_ADMIN_NOTE}</Text>}

        <View style={styles.tabs} accessibilityRole="tablist">
          {REWARDS_TABS.map((t) => (
            <Pressable key={t.key} onPress={() => setTab(t.key)} accessibilityRole="tab" accessibilityState={{ selected: tab === t.key }} style={[styles.tab, tab === t.key && styles.tabOn]}>
              <Text style={[styles.tabText, tab === t.key && { color: colors.ink }]} numberOfLines={1}>{t.label}</Text>
            </Pressable>
          ))}
        </View>

        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : !data ? <ActivityIndicator color={colors.brandPrimary} /> : (
          <>
            {tab === 'offers' && (
              offers.length === 0 ? (
                <View style={styles.card}>
                  <Text style={fonts.title}>Offers</Text>
                  <Text style={fonts.small}>{emptyNote ?? OFFERS_EMPTY_NOTE}</Text>
                </View>
              ) : activeOffers.length === 0 ? (
                <View style={styles.card}>
                  <Text style={fonts.title}>Offers</Text>
                  <Text style={fonts.small}>{OFFERS_ACTIVE_EMPTY_NOTE}</Text>
                </View>
              ) : (
                <View style={styles.offerGrid}>
                  {activeOffers.map((o) => (
                    <View key={o.promotionId} style={styles.offerCell}>
                      <OfferCard offer={o} onOpen={() => setOpenId(o.promotionId)} />
                    </View>
                  ))}
                </View>
              )
            )}
            {tab === 'redeemed' && (
              redeemedOffers.length === 0 ? (
                <View style={styles.card}>
                  <Text style={fonts.title}>Redeemed</Text>
                  <Text style={fonts.small}>{REDEEMED_EMPTY_NOTE}</Text>
                </View>
              ) : (
                <View style={styles.offerGrid}>
                  {redeemedOffers.map((o) => (
                    <View key={o.promotionId} style={styles.offerCell}>
                      <OfferCard offer={o} onOpen={() => setOpenId(o.promotionId)} />
                    </View>
                  ))}
                </View>
              )
            )}
            {sheetOpen && openOffer && data && (
              <OfferUnlockSheet
                offer={openOffer}
                balance={data.balance}
                onClose={() => setOpenId(null)}
                onUnlocked={(next, nextBalance) => {
                  setData((cur) => (cur ? { ...cur, balance: nextBalance } : cur));
                  setOffers((cur) => cur.map((x) => (x.promotionId === next.promotionId ? next : x)));
                }}
              />
            )}

            {tab === 'cashback' && (
              <View style={styles.card}>
                <View style={styles.cardHead}>
                  <Ionicons name="card-outline" size={22} color={colors.brandPrimary} />
                  <Text style={fonts.title}>Instant UK cashback</Text>
                </View>
                {data.cashback.enabled && data.cashback.url ? (
                  <>
                    <Text style={fonts.small}>Earn cashback when you shop with UK retailers. It is separate from your Scores.</Text>
                    <Pressable style={styles.cta} accessibilityRole="button" onPress={() => WebBrowser.openBrowserAsync(data.cashback.url as string)}>
                      <Text style={styles.ctaText}>Open cashback</Text>
                    </Pressable>
                  </>
                ) : (
                  <Text style={fonts.small}>{CASHBACK_SOON_NOTE} Keep earning Scores in the meantime.</Text>
                )}
              </View>
            )}

            {tab === 'gift' && (
              <>
                <Text style={fonts.small}>UK e-gift cards for Amazon, Greggs, Costa, Sports Direct, Uber Eats and more. We email your card.</Text>
                {data.giftCards.map((g) => (
                  <RewardListItem key={g.slug} title={giftTitle(g.valueGbp)} cost={g.cost} balance={data.balance} available={g.available}
                    unavailableNote={GIFT_SOON_NOTE} icon="gift-outline" onPress={() => confirmGift(g.id, giftTitle(g.valueGbp), g.cost)} />
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  balance: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  balanceText: { color: colors.brandPrimary, fontWeight: '700', fontSize: 14 },
  note: { ...fonts.small, color: '#F0E2BE', padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface1, borderWidth: 1, borderColor: 'rgba(240,226,190,0.3)' },
  tabs: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface1, width: '100%' },
  tab: { flex: 1, minWidth: 0, minHeight: 40, paddingHorizontal: 4, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: colors.brandPrimary },
  tabText: { color: 'rgba(255,255,255,0.8)', fontWeight: '700', fontSize: 12 },
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface1, borderWidth: 1, borderColor: colors.border },
  offerGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  offerCell: { width: '50%', padding: 6 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cta: { alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 20, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: 'center', justifyContent: 'center' },
  ctaText: { color: colors.ink, fontWeight: '700', fontSize: 14, fontFamily: display.bold },
});
