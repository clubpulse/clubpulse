// The Applause icon: clapping hands, the same gold wiggle as the website's animated icon. It claps when it turns on (a quick
// scale and rotate burst, driven by the tap), takes a small bow when it turns off, and while it is on it gives a little wiggle
// now and then. Plain Animated, like MotionIcon, so no extra native library. Still when the phone is set to reduce motion.

import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useReducedMotion } from './Magic';

const GOLD = '#EFC84A';

export function ApplauseIcon({ on, size = 20, offColor }: { on: boolean; size?: number; offColor: string }) {
  const reduced = useReducedMotion();
  const burst = useRef(new Animated.Value(0)).current; // 0 at rest; a tap runs it 0 -> 1 -> 0
  const idle = useRef(new Animated.Value(0)).current;
  const before = useRef(on);

  // A tap flips `on`; that is what claps. The first draw does not.
  useEffect(() => {
    if (before.current === on) return;
    before.current = on;
    if (reduced) return;
    burst.stopAnimation();
    burst.setValue(0);
    Animated.sequence(on
      ? [Animated.timing(burst, { toValue: 1, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.spring(burst, { toValue: 0, friction: 3, tension: 160, useNativeDriver: true })]
      : [Animated.timing(burst, { toValue: -0.4, duration: 90, useNativeDriver: true }), Animated.timing(burst, { toValue: 0, duration: 140, useNativeDriver: true })]).start();
  }, [on, reduced, burst]);

  // While on: a small wiggle every few seconds, as on the website
  useEffect(() => {
    if (!on || reduced) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(4200),
      Animated.timing(idle, { toValue: -1, duration: 110, useNativeDriver: true }),
      Animated.timing(idle, { toValue: 1, duration: 130, useNativeDriver: true }),
      Animated.timing(idle, { toValue: -0.5, duration: 110, useNativeDriver: true }),
      Animated.timing(idle, { toValue: 0, duration: 110, useNativeDriver: true }),
    ]));
    loop.start();
    return () => { loop.stop(); idle.setValue(0); };
  }, [on, reduced, idle]);

  const style = {
    transform: [
      { scale: burst.interpolate({ inputRange: [-0.4, 0, 1], outputRange: [0.85, 1, 1.35] }) },
      { rotate: Animated.add(burst.interpolate({ inputRange: [-0.4, 0, 1], outputRange: [0, 0, -14] }), idle.interpolate({ inputRange: [-1, 0, 1], outputRange: [-9, 0, 8] })).interpolate({ inputRange: [-40, 40], outputRange: ['-40deg', '40deg'] }) },
    ],
  };
  return (
    <Animated.View style={style} accessibilityElementsHidden importantForAccessibility="no">
      <MaterialCommunityIcons name="hand-clap" size={size} color={on ? GOLD : offColor} />
    </Animated.View>
  );
}
