// A small animated vector icon. The same drift the hero uses, on an Ionicons glyph.
// Stops when the phone is set to reduce motion.

import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useReducedMotion } from './Magic';

type Name = React.ComponentProps<typeof Ionicons>['name'];

export function MotionIcon({ name, color, size = 22 }: { name: Name; color: string; size?: number }) {
  const reduced = useReducedMotion();
  const drift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(drift, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(drift, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [drift, reduced]);

  const motion = reduced ? undefined : {
    transform: [
      { translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) },
      { scale: drift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
    ],
  };

  return (
    <Animated.View style={motion} accessibilityElementsHidden importantForAccessibility="no">
      <Ionicons name={name} size={size} color={color} />
    </Animated.View>
  );
}
