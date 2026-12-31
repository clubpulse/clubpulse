// The app's loading indicator: the SHIFTUP symbol drawn from its own dots, with a soft light that travels round the ring while the
// lime dot breathes. A drop-in for React Native's ActivityIndicator (same `size`, `style` and `color` props; the colour is ignored
// because the logo keeps its own). Runs on the native thread and holds still when the phone has Reduce Motion on.

import { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, View, type StyleProp, type ViewStyle } from 'react-native';
import { LOGO_BOX } from '../constants/logoDots';
import { LOGO_DOTS_LIGHT } from '../constants/logoDotsLight';
import { useReducedMotion } from './Magic';

const SECTORS = 8;
const CX = LOGO_BOX.x + LOGO_BOX.size / 2;
const CY = LOGO_BOX.y + LOGO_BOX.size / 2;
const isLime = (hex: string) => { const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); return g > 200 && b < 120 && r > 120; };

type Dot = { x: number; y: number; r: number; color: string };
// Which sector of the ring each dot sits in, worked out once
const GROUPS: Dot[][] = (() => {
  const g: Dot[][] = Array.from({ length: SECTORS + 1 }, () => []);
  for (const [x, y, r, color] of LOGO_DOTS_LIGHT) {
    if (isLime(color)) { g[SECTORS].push({ x, y, r, color }); continue; }
    const a = (Math.atan2(y - CY, x - CX) + Math.PI) / (2 * Math.PI);
    g[Math.min(SECTORS - 1, Math.floor(a * SECTORS))].push({ x, y, r, color });
  }
  return g;
})();

type Props = { size?: 'small' | 'large' | number; color?: string; style?: StyleProp<ViewStyle>; animating?: boolean };

function Loader({ size = 'small', style }: Props) {
  const px = typeof size === 'number' ? size : size === 'large' ? 64 : 24;
  const reduced = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;
  const unit = px / LOGO_BOX.size;
  // At button size the full 200 dots would be sub-pixel, so draw every fourth one a little larger
  const coarse = px < 40;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [t, reduced]);

  const layers = useMemo(() => GROUPS.map((dots, gi) => {
    const picked = coarse ? dots.filter((_, i) => i % 4 === 0) : dots;
    return picked.map((d, i) => (
      <View key={`${gi}-${i}`} style={{
        position: 'absolute', backgroundColor: d.color,
        width: Math.max(1.5, d.r * 2 * unit * (coarse ? 1.9 : 1)), height: Math.max(1.5, d.r * 2 * unit * (coarse ? 1.9 : 1)),
        borderRadius: 99, left: (d.x - LOGO_BOX.x) * unit - Math.max(0.75, d.r * unit * (coarse ? 1.9 : 1)), top: (d.y - LOGO_BOX.y) * unit - Math.max(0.75, d.r * unit * (coarse ? 1.9 : 1)),
      }} />
    ));
  }), [unit, coarse]);

  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Loading" style={[{ width: px, height: px, alignSelf: 'center' }, style]}>
      {layers.map((dots, gi) => (
        <Animated.View key={gi} style={{ position: 'absolute', left: 0, top: 0, width: px, height: px, opacity: reduced ? 1 : wave(t, gi === SECTORS ? 0.5 : gi / SECTORS) }}>{dots}</Animated.View>
      ))}
    </View>
  );
}

// Brightness over one turn, shifted so each sector peaks at its own moment (the lime dot sits opposite the sweep). Sampled so it wraps
// smoothly and can run on the native thread.
const STEPS = 16;
const INPUT = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);
function wave(t: Animated.Value, peak: number) {
  return t.interpolate({
    inputRange: INPUT,
    outputRange: INPUT.map((u) => { const x = (((u - peak) % 1) + 1) % 1; return 0.3 + 0.7 * (0.5 + 0.5 * Math.cos(2 * Math.PI * x)); }),
  });
}

export const LogoLoader = memo(Loader);
/** Same name as React Native's spinner so a screen can switch by changing one import. */
export const ActivityIndicator = LogoLoader;
