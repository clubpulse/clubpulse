// The header card of a pillar page: a dark card with the pillar's two colours drifting behind it, a dotted grid,
// a light that travels round the edge, the small "Pillar n of 4" label with its live dot, a title whose colour
// slowly shifts, one line of description, and a vector emblem. The footer already switches pillars, and the
// first card below is the action, so this card stays to the point. Motion stops when the phone asks for it.

import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Hero, useReducedMotion } from './Magic';
import { Glyph } from './Glyph';
import { PILLARS, type Pillar } from '../lib/pillars';
import { pillarDisplay, spacing } from '../constants/theme';

const DOT = 26;

/** A faint grid of dots, strongest at the top left, like the website's dotted backdrop. */
function Dots() {
  const cols = 14, rows = 8;
  const dots = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const fade = 1 - Math.min(1, Math.hypot(c / cols - 0.25, (r / rows - 0.2) * 1.1) / 0.85);
    if (fade <= 0.05) continue;
    dots.push(<View key={`${r}-${c}`} style={{ position: 'absolute', left: c * DOT, top: r * DOT, width: 2, height: 2, borderRadius: 1, backgroundColor: '#fff', opacity: 0.18 * fade }} />);
  }
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>{dots}</View>;
}

/** A small light that travels once round the edge of the card every seven seconds. */
function Beam({ from, to, w, h }: { from: string; to: string; w: number; h: number }) {
  const reduced = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced || !w || !h) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 7000, easing: Easing.linear, useNativeDriver: true }));
    t.setValue(0);
    loop.start();
    return () => loop.stop();
  }, [t, reduced, w, h]);
  if (reduced || !w || !h) return null;
  const P = 2 * (w + h);
  const stops = [0, w / P, (w + h) / P, (2 * w + h) / P, 1];
  const x = t.interpolate({ inputRange: stops, outputRange: [0, w, w, 0, 0] });
  const y = t.interpolate({ inputRange: stops, outputRange: [0, 0, h, h, 0] });
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no">
      <Animated.View style={{ position: 'absolute', left: -5, top: -5, width: 10, height: 10, borderRadius: 5, backgroundColor: from, shadowColor: from, shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, transform: [{ translateX: x }, { translateY: y }] }} />
      <Animated.View style={{ position: 'absolute', left: -9, top: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: to, opacity: 0.18, transform: [{ translateX: x }, { translateY: y }] }} />
    </View>
  );
}

/** The live dot: it pulses. */
function LiveDot({ colour }: { colour: string }) {
  const reduced = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(t, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(t, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [t, reduced]);
  return <Animated.View accessibilityElementsHidden importantForAccessibility="no" style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colour, shadowColor: colour, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 }, opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }), transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }] }} />;
}

/** The title's colour drifts from white to the pillar's two colours and back, as the website's title shines. */
function ShineTitle({ title, from, to }: { title: string; from: string; to: string }) {
  const reduced = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 6000, easing: Easing.linear, useNativeDriver: false }));
    t.setValue(0);
    loop.start();
    return () => loop.stop();
  }, [t, reduced]);
  const color = reduced ? '#FFFFFF' : t.interpolate({ inputRange: [0, 0.28, 0.52, 0.78, 1], outputRange: ['#FFFFFF', from, to, '#FFFFFF', '#FFFFFF'] });
  // Dynamic Type grows the title, but not so far that a long word breaks across lines
  return <Animated.Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.title, { color }]}>{title}</Animated.Text>;
}

export function PillarHeader({ pillar }: { pillar: Pillar }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const n = PILLARS.findIndex((p) => p.key === pillar.key) + 1;
  return (
    <Hero from={pillar.from} to={pillar.to} style={styles.hero}>
      <View onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} pointerEvents="none" style={StyleSheet.absoluteFill} />
      <Dots />
      <Beam from={pillar.from} to={pillar.to} w={box.w} h={box.h} />
      <View style={styles.top}>
        <View style={styles.copy}>
          <View style={styles.eyebrowRow}>
            <LiveDot colour={pillar.from} />
            <Text style={styles.eyebrow} maxFontSizeMultiplier={1.3}>Pillar {n} of {PILLARS.length}</Text>
          </View>
          <ShineTitle title={pillar.title} from={pillar.from} to={pillar.to} />
          <Text style={styles.tagline}>{pillar.tagline}</Text>
        </View>
        <View style={[styles.bigIcon, { shadowColor: pillar.from }]}><Glyph e={pillar.emoji} size={52} colour={pillar.from} /></View>
      </View>
    </Hero>
  );
}

const styles = StyleSheet.create({
  hero: { padding: 20, gap: spacing.lg },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  copy: { flex: 1, minWidth: 0 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' },
  title: { fontFamily: pillarDisplay.heavy, fontSize: 36, lineHeight: 42, letterSpacing: -1, marginTop: 8, marginBottom: 8 },
  tagline: { fontSize: 15, lineHeight: 22, color: 'rgba(255,255,255,0.74)' },
  bigIcon: { transform: [{ rotate: '-6deg' }], shadowOpacity: 0.8, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, paddingTop: 4 },
});
