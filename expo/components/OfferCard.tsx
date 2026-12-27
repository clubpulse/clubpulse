import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as ReactNative from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { colors, display, fonts, radius, spacing } from '../constants/theme';
import { copyVoucherCode } from '../lib/copyVoucherCode';
import { newIdempotencyKey, type MemberOfferView } from '../lib/rewardsV1';
import { api, ApiError } from '../lib/api';

export function OfferCard({ offer, balance, onUnlocked }: {
  offer: MemberOfferView;
  balance: number;
  onUnlocked: (next: MemberOfferView, balance: number) => void;
}) {
  const [step, setStep] = useState<'idle' | 'confirm' | 'busy'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const key = useRef<string | null>(null);
  const short = offer.scoreCost - balance;

  async function copyCode() {
    if (!offer.voucherCode) return;
    try {
      const result = await copyVoucherCode(
        offer.voucherCode,
        () => ReactNative.Clipboard,
        (content) => ReactNative.Share.share(content),
      );
      if (result !== 'copied') return;
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Copying a voucher code must never crash the Offers screen on 1.1.0.
    }
  }

  async function unlock() {
    setStep('busy');
    setError(null);
    key.current = key.current ?? newIdempotencyKey();
    try {
      const res = await api<{ voucherCode?: string; shopUrl?: string; url?: string; balance?: number }>('/api/rewards/unlock-offer', {
        method: 'POST', body: { promotionId: offer.promotionId, idempotencyKey: key.current },
      });
      onUnlocked({
        ...offer, unlocked: true, voucherCode: res.voucherCode, shopUrl: res.shopUrl ?? res.url,
      }, typeof res.balance === 'number' ? res.balance : balance);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');
      setStep('confirm');
      key.current = null;
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.badge}>{offer.badge}</Text>
      <Text style={styles.brand}>{offer.advertiserName}</Text>
      <Text style={fonts.small}>{offer.title}</Text>
      <Text style={styles.cost}>{offer.unlocked ? 'Unlocked' : `${offer.scoreCost.toLocaleString('en-GB')} Scores`}</Text>

      {offer.unlocked ? (
        <View style={{ gap: spacing.sm }}>
          {!!offer.voucherCode && <Text style={styles.code} selectable={true}>{offer.voucherCode}</Text>}
          {!!offer.voucherCode && (
            <Pressable style={styles.quiet} accessibilityRole="button" onPress={copyCode}>
              <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={16} color={colors.white} />
              <Text style={styles.quietText}>{copied ? 'Copied' : 'Copy code'}</Text>
            </Pressable>
          )}
          {!!offer.shopUrl && (
            <Pressable style={styles.cta} accessibilityRole="button" onPress={() => WebBrowser.openBrowserAsync(offer.shopUrl as string)}>
              <Text style={styles.ctaText}>Shop at {offer.advertiserName}</Text>
            </Pressable>
          )}
        </View>
      ) : short > 0 ? (
        <Text style={fonts.small}>{short.toLocaleString('en-GB')} more Scores needed</Text>
      ) : step === 'idle' ? (
        <Pressable style={styles.cta} accessibilityRole="button" onPress={() => setStep('confirm')}>
          <Text style={styles.ctaText}>Unlock</Text>
        </Pressable>
      ) : (
        <View style={{ gap: spacing.sm }}>
          <Text style={[fonts.small, { color: colors.white }]}>
            Spend {offer.scoreCost.toLocaleString('en-GB')} Scores on {offer.advertiserName}? You will have {(balance - offer.scoreCost).toLocaleString('en-GB')} left.
          </Text>
          <View style={styles.row}>
            <Pressable style={styles.quiet} accessibilityRole="button" onPress={() => { setStep('idle'); setError(null); }} disabled={step === 'busy'}>
              <Text style={styles.quietText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.cta} accessibilityRole="button" onPress={unlock} disabled={step === 'busy'}>
              <Text style={styles.ctaText}>{step === 'busy' ? 'Working' : 'Confirm'}</Text>
            </Pressable>
          </View>
        </View>
      )}
      {!!error && <Text style={{ color: colors.danger }}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface1, borderWidth: 1, borderColor: colors.border },
  badge: { color: colors.brandPrimary, fontWeight: '700', fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase' },
  brand: { fontFamily: display.heavy, fontSize: 16, color: colors.white },
  cost: { fontFamily: display.heavy, color: colors.brandPrimary, fontSize: 22 },
  code: { fontFamily: 'monospace', fontSize: 18, fontWeight: '700', letterSpacing: 1, color: colors.white, backgroundColor: colors.background, borderWidth: 1, borderColor: 'rgba(198,255,26,0.35)', borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 12, textAlign: 'center' },
  cta: { alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 20, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaText: { color: colors.ink, fontWeight: '700', fontSize: 14, fontFamily: display.bold },
  quiet: { alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 20, borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  quietText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  row: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
});
