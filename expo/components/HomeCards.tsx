// The four launch cards under the role header. Text and empty states come from the server.

import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api, ApiError } from '../lib/api';
import { cardTarget, type HomeCard } from '../lib/homeCards';
import type { PageRole, Target } from '../lib/rolePages';
import { GlowCard } from './Magic';
import { colors, display, fonts, spacing } from '../constants/theme';

/** Loads the four cards for one role. `load` can be called again to refresh. */
export function useHomeCards(role: PageRole | null) {
  const [cards, setCards] = useState<HomeCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!role) return;
    try {
      const res = await api<{ role: PageRole; cards: HomeCard[] }>(`/api/home/cards?role=${role}`);
      if (res.role === role) setCards(res.cards);
      setError(null);
    } catch (e) {
      // A locked account is handled by the locked screen, not by an error here
      if (!(e instanceof ApiError && e.locked)) setError('Could not load your cards.');
    }
  }, [role]);

  useEffect(() => { setCards(null); load(); }, [load]);
  return { cards, error, load };
}

export function HomeCards({ cards, error, onRetry, tint }: { cards: HomeCard[] | null; error: string | null; onRetry: () => void; tint: string }) {
  const router = useRouter();
  const go = (to: Target) => {
    if ('screen' in to) router.push(to.screen as never);
    else router.push({ pathname: '/web', params: { path: to.web, title: to.title, camera: to.camera ? '1' : '0' } });
  };

  if (!cards && !error) return <ActivityIndicator color={tint} style={{ marginTop: spacing.lg }} />;
  if (!cards) {
    return (
      <GlowCard>
        <Text style={fonts.regular}>{error}</Text>
        <Pressable onPress={onRetry} accessibilityRole="button"><Text style={[styles.link, { color: tint }]}>Try again</Text></Pressable>
      </GlowCard>
    );
  }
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
