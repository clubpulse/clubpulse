// The four launch cards under the role header. Text and empty states come from the server.

import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from './LogoLoader';
import { useRouter } from 'expo-router';
import { api, ApiError } from '../lib/api';
import { cardTarget, type HomeCard } from '../lib/homeCards';
import { DEFAULT_CARDS } from '../lib/homeCardDefaults';
import type { PageRole, Target } from '../lib/rolePages';
import { GlowCard } from './Magic';
import { colors, display, fonts, spacing } from '../constants/theme';

/**
 * Loads the four cards for one role. The server is the source of truth. If it cannot send them (the site the app talks to
 * does not have the route yet, or the call fails) the cards are built from the same wording with nothing to show yet,
 * so Home never shows an error box. A locked account is handled by the locked screen.
 */
export type Child = { id: string; name: string };

export function useHomeCards(role: PageRole | null, child: string | null = null) {
  const [cards, setCards] = useState<HomeCard[] | null>(null);
  const [children, setChildren] = useState<Child[]>([]);

  const load = useCallback(async () => {
    if (!role) return;
    try {
      const res = await api<{ role: PageRole; cards: HomeCard[]; children?: Child[] }>(`/api/home/cards?role=${role}${role === 'parent' && child ? `&child=${child}` : ''}`);
      if (res.role === role) { setCards(res.cards); setChildren(res.children ?? []); }
    } catch (e) {
      if (e instanceof ApiError && e.locked) return;
      setCards(DEFAULT_CARDS[role]);
    }
  }, [role, child]);

  useEffect(() => { setCards(null); load(); }, [load]);
  return { cards, children, load };
}

export function HomeCards({ cards, tint }: { cards: HomeCard[] | null; tint: string }) {
  const router = useRouter();
  const go = (to: Target) => {
    if ('screen' in to) router.push(to.screen as never);
    else router.push({ pathname: '/web', params: { path: to.web, title: to.title, camera: to.camera ? '1' : '0' } });
  };

  if (!cards) return <ActivityIndicator size="large" color={tint} style={{ marginTop: spacing.lg }} />;
  return (
    <View style={styles.wrap}>
      {cards.map((card, i) => {
        const target = cardTarget(card.href);
        return (
          <GlowCard key={card.key} index={i + 1} tint={tint} onPress={target ? () => go(target) : undefined} label={`${card.title}. ${card.headline}`}>
            <Text style={[styles.eyebrow, { color: tint }]}>{card.title.toUpperCase()}</Text>
            <Text style={styles.headline}>{card.headline}</Text>
            {!!card.detail && <Text style={[fonts.small, { marginTop: 4, lineHeight: 19 }]}>{card.detail}</Text>}
            {target && <Text style={[styles.link, { color: tint }]}>{card.cta}  →</Text>}
          </GlowCard>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
  headline: { fontFamily: display.heavy, fontSize: 21, color: colors.white, letterSpacing: -0.3, marginTop: 6 },
  link: { fontSize: 14, fontWeight: '700', marginTop: spacing.md },
});
