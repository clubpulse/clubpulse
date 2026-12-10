// Animated vector icons for the pillar pages. The same idea as the website's Glyph (src/components/icons/Glyph.tsx):
// each page's emoji key draws a vector icon in its own colour, with a small motion that suits it (a flame flickers,
// a bell rings, a heart beats). The emoji is only a key here; it is never drawn. Motion stops when the phone is
// set to reduce motion.

import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useReducedMotion } from './Magic';

import { glyphFor, MUTED_COLOUR, type Motion } from './GlyphMap';

// One loop per motion: length in ms, and how it moves over 0..1
const LOOP: Record<Exclude<Motion, 'none'>, { ms: number; from: number[]; style: (v: Animated.Value) => object }> = {
  float: { ms: 3600, from: [0, 1], style: (v) => ({ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) }] }) },
  beat: { ms: 2200, from: [0, 0.15, 0.3, 0.45, 1], style: (v) => ({ transform: [{ scale: v.interpolate({ inputRange: [0, 0.15, 0.3, 0.45, 1], outputRange: [1, 1.18, 1, 1.12, 1] }) }] }) },
  twinkle: { ms: 3000, from: [0, 1], style: (v) => ({ opacity: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.85, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.14, 1] }) }, { rotate: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '8deg', '0deg'] }) }] }) },
  ring: { ms: 4000, from: [0, 1], style: (v) => ({ transform: [{ rotate: v.interpolate({ inputRange: [0, 0.6, 0.65, 0.75, 0.85, 0.92, 1], outputRange: ['0deg', '0deg', '14deg', '-12deg', '8deg', '-4deg', '0deg'] }) }] }) },
  flicker: { ms: 1600, from: [0, 1], style: (v) => ({ transform: [{ scaleX: v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [1, 1.06, 0.96, 1.04, 1] }) }, { scaleY: v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [1, 0.96, 1.06, 1, 1] }) }] }) },
  wiggle: { ms: 5000, from: [0, 1], style: (v) => ({ transform: [{ rotate: v.interpolate({ inputRange: [0, 0.7, 0.78, 0.86, 0.94, 1], outputRange: ['0deg', '0deg', '-9deg', '8deg', '-4deg', '0deg'] }) }] }) },
  spin: { ms: 14000, from: [0, 1], style: (v) => ({ transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }) },
};

export function Glyph({ e, size = 22, colour, motion }: { e: string; size?: number; colour?: string; motion?: Motion }) {
  const reduced = useReducedMotion();
  const def = glyphFor(e);
  const kind = motion ?? def?.motion ?? 'none';
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced || kind === 'none') return;
    const { ms } = LOOP[kind];
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: ms, easing: kind === 'spin' ? Easing.linear : Easing.inOut(Easing.sin), useNativeDriver: true }));
    t.setValue(0);
    loop.start();
    return () => loop.stop();
  }, [t, reduced, kind]);

  const colourOf = colour ?? def?.colour ?? MUTED_COLOUR;
  const icon = !def ? <Feather name="circle" size={size} color={colourOf} />
    : def.set === 'f' ? <Feather name={def.name as never} size={size} color={colourOf} />
    : <MaterialCommunityIcons name={def.name as never} size={size} color={colourOf} />;
  const style = reduced || kind === 'none' ? undefined : LOOP[kind].style(t);

  // Decorative: the card or button it sits in carries the label
  return <View accessibilityElementsHidden importantForAccessibility="no"><Animated.View style={style}>{icon}</Animated.View></View>;
}
