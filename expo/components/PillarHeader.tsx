// The header of a pillar page: a flat broadcast header with a 3px pillar-colour bar, the title in Barlow Condensed and one
// quiet line. No glow, beam, dotted grid or pulsing dot.

import { StyleSheet, Text, View } from 'react-native';
import type { Pillar } from '../lib/pillars';
import { pillarDisplay } from '../constants/theme';

export function PillarHeader({ pillar }: { pillar: Pillar }) {
  // A flat broadcast header: a 3px pillar bar, the title in the condensed face, one quiet line. No glow, no beam, no dots.
  return (
    <View style={[styles.head, { borderLeftColor: pillar.from }]}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>{pillar.title}</Text>
      <Text style={styles.tagline}>{pillar.tagline}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { borderLeftWidth: 3, paddingLeft: 14, paddingBottom: 6, gap: 6 },
  title: { fontFamily: pillarDisplay.heavy, fontSize: 44, lineHeight: 46, letterSpacing: -0.3, textTransform: 'uppercase', color: '#FFFFFF' },
  tagline: { fontSize: 15, lineHeight: 22, color: 'rgba(255,255,255,0.74)' },
});
