// The pieces the role pages are built from: a flat header panel, numbers that count up, and cards
// that fade in one after another and press in gently when touched. Everything
// stops moving for people who have asked their phone to reduce motion.

import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { colors, radius } from '../constants/theme';

/** True when the person has asked their phone to cut down on motion. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => { if (live) setReduced(on); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { live = false; sub.remove(); };
  }, []);
  return reduced;
}

/** A flat header panel with a restrained rule in the role colour. No moving or glowing backgrounds. */
export function Hero({ from, children, style }: { from: string; to?: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.hero, { borderColor: `${from}55` }, style]}>
      {children}
    </View>
  );
}

const format = (n: number) => Math.round(n).toLocaleString('en-GB');

/** A number that counts up to its value when it appears. Screen readers hear the final figure. */
export function CountUp({ value, style, duration = 1100 }: { value: number; style?: StyleProp<TextStyle>; duration?: number }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced || value === 0) return;
    progress.setValue(0);
    const id = progress.addListener(({ value: t }) => setShown(value * t));
    Animated.timing(progress, { toValue: 1, duration, easing: Easing.out(Easing.poly(4)), useNativeDriver: false }).start();
    return () => progress.removeListener(id);
  }, [value, duration, reduced, progress]);

  return <Text style={[{ fontVariant: ['tabular-nums'] }, style]} accessibilityLabel={format(value)}>{format(reduced ? value : shown)}</Text>;
}

/** A card that fades up into place (later for a higher `index`) and presses in when touched. */
export function GlowCard({ index = 0, tint, onPress, label, style, slot, children }: {
  index?: number; tint?: string; onPress?: () => void; label?: string; style?: StyleProp<ViewStyle>;
  /** How the card sits among its neighbours (its share of a row), as opposed to how it looks */
  slot?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const appear = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) { appear.setValue(1); return; }
    Animated.timing(appear, { toValue: 1, duration: 360, delay: index * 45, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [appear, index, reduced]);

  const pressTo = (to: number) => Animated.spring(press, { toValue: to, useNativeDriver: true, speed: 40, bounciness: 4 }).start();
  const motion = {
    opacity: appear,
    transform: [
      { translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) },
      { scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.985] }) },
    ],
  };
  const look = [styles.card, tint ? { borderColor: `${tint}33` } : null, style, motion];
  if (!onPress) return <Animated.View style={[slot, look]}>{children}</Animated.View>;
  return (
    <Pressable style={slot} onPress={onPress} onPressIn={() => pressTo(1)} onPressOut={() => pressTo(0)} accessibilityRole="button" accessibilityLabel={label}>
      <Animated.View style={[look, slot ? { flex: 1 } : null]}>{children}</Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: 'hidden', borderRadius: radius.xl, borderWidth: 1, backgroundColor: '#0E1530', padding: 22 },
  card: { backgroundColor: colors.surface1, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: 16 },
});
