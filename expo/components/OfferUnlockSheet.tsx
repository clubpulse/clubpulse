import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ReactNative from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { colors, display, fonts, radius, spacing } from '../constants/theme';
import { copyVoucherCode } from '../lib/copyVoucherCode';
import { extractOfferHeadline, formatOfferExpiry } from '../../src/lib/rewards/offerHeadline';
import { offerTermsDisplay } from '../../src/lib/rewards/offerTerms';
import { usageForOffer } from '../../src/lib/rewards/offerUsage';
import { newIdempotencyKey, type MemberOfferView } from '../lib/rewardsV1';
import { api, ApiError } from '../lib/api';

export function OfferUnlockSheet({ offer, balance, onClose, onUnlocked }: {
  offer: MemberOfferView;
  balance: number;
  onClose: () => void;
  onUnlocked: (next: MemberOfferView, balance: number) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const key = useRef<string | null>(null);
  const { headline } = extractOfferHeadline(offer);
  const short = offer.scoreCost - balance;
  const expiry = formatOfferExpiry(offer.endDate);
  const usage = usageForOffer(offer);
  const termsText = offerTermsDisplay(offer.terms);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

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
    } catch {
      // Copying a voucher code must never crash the Offers screen on 1.1.0.
    }
  }

  async function unlock() {
    if (short > 0) {
      setError(`${short.toLocaleString('en-GB')} more Scores needed`);
      return;
    }
    setBusy(true);
    setError(null);
    key.current = key.current ?? newIdempotencyKey();
    try {
      const res = await api<{ voucherCode?: string; shopUrl?: string; url?: string; balance?: number }>('/api/rewards/unlock-offer', {
        method: 'POST', body: { promotionId: offer.promotionId, idempotencyKey: key.current },
      });
      onUnlocked({
        ...offer, unlocked: true, voucherCode: res.voucherCode, shopUrl: res.shopUrl ?? res.url,
      }, typeof res.balance === 'number' ? res.balance : balance);
      setBusy(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');
      setBusy(false);
      key.current = null;
    }
  }

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.wrap}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
        <View style={styles.sheet} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <View style={styles.head}>
              <View style={{ flex: 1, gap: 8 }}>
                <Text style={styles.brand}>{offer.advertiserName}</Text>
                <Text style={styles.headline}>{headline}</Text>
              </View>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={styles.close}>
                <Ionicons name="close" size={18} color={colors.white} />
              </Pressable>
            </View>
            <Text style={fonts.small}>{offer.title}</Text>
            <View style={styles.usagePill}>
              <Text style={styles.usageText}>{usage.usageLabel}</Text>
            </View>
            <View style={styles.terms}>
              <View style={styles.termsHead}>
                <Ionicons name="document-text-outline" size={14} color="rgba(255,255,255,0.78)" />
                <Text style={styles.termsTitle}>Terms & conditions</Text>
              </View>
              <ScrollView style={styles.termsBody} nestedScrollEnabled>
                <Text style={styles.termsText}>{termsText}</Text>
              </ScrollView>
              {!!expiry && <Text style={styles.termsMeta}>{expiry}</Text>}
              <Text style={styles.termsMeta}>{usage.usageLabel}</Text>
            </View>

            {offer.unlocked ? (
              <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
                {!!offer.voucherCode && <Text style={styles.code} selectable={true}>{offer.voucherCode}</Text>}
                <View style={styles.actions}>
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
              </View>
            ) : (
              <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
                <Pressable style={[styles.cta, styles.ctaWide, busy && { opacity: 0.7 }]} accessibilityRole="button" onPress={unlock} disabled={busy}>
                  <Text style={styles.ctaText}>{busy ? 'Working' : `Unlock for ${offer.scoreCost.toLocaleString('en-GB')} Scores`}</Text>
                </Pressable>
                {short > 0 && !error && <Text style={styles.note}>{short.toLocaleString('en-GB')} more Scores needed</Text>}
              </View>
            )}
            {!!error && <Text style={{ color: colors.danger }}>{error}</Text>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(6,10,24,0.66)' },
  backdrop: { flex: 1 },
  sheet: {
    backgroundColor: colors.surface1, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderWidth: 1, borderColor: colors.border, maxHeight: '86%', padding: spacing.lg, paddingBottom: spacing.xxl,
  },
  body: { gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  brand: { fontFamily: display.heavy, fontSize: 22, color: colors.white },
  headline: { fontFamily: display.heavy, fontSize: 36, lineHeight: 38, letterSpacing: -0.8, color: colors.brandPrimary },
  close: { width: 44, height: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  note: { fontSize: 12, lineHeight: 17, color: colors.textMuted as string },
  usagePill: {
    alignSelf: 'flex-start', minHeight: 22, paddingHorizontal: 8, borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center',
  },
  usageText: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.78)' },
  terms: {
    gap: 8, padding: 12, borderRadius: radius.md, backgroundColor: colors.background,
    borderWidth: 1, borderColor: colors.border,
  },
  termsHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  termsTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase', color: 'rgba(255,255,255,0.78)' },
  termsBody: { maxHeight: 160 },
  termsText: { fontSize: 13, lineHeight: 20, color: 'rgba(255,255,255,0.78)' },
  termsMeta: { fontSize: 12, lineHeight: 17, color: 'rgba(255,255,255,0.62)' },
  code: { fontFamily: 'monospace', fontSize: 18, fontWeight: '700', letterSpacing: 1, color: colors.white, backgroundColor: colors.background, borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)', borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 12, textAlign: 'center' },
  actions: { flexDirection: 'column', gap: spacing.sm },
  cta: { flex: 1, minHeight: 44, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaWide: { alignSelf: 'stretch' },
  ctaText: { color: colors.ink, fontWeight: '700', fontSize: 14, fontFamily: display.bold },
  quiet: { flex: 1, minHeight: 44, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  quietText: { color: colors.white, fontWeight: '700', fontSize: 14 },
});
